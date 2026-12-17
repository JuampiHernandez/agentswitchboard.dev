/**
 * Architectural Roles: the 9 layers of a production AI agent stack
 * (Authorization, Testing & Evals, Guardrails, Sandboxes, Memory,
 * Observability, Orchestration, Autonomous & Coding Agents, and Connectors),
 * defined in content/roles.json.
 *
 * Approach A (derived + optional explicit override):
 * - A listing with an explicit `agent.roles` array matches exactly those roles.
 * - Every other listing is classified deterministically from its categories,
 *   tags, name, description, and skills against each role's rule in
 *   content/roles.json.
 *
 * Website views (/roles/[slug], /browse?role=) show Featured and Sponsored
 * fits first, labeled (lib/promoted.ts). REST endpoints (/api/roles,
 * /api/roles/[slug], /api/agents?role=) and AI-assistant surfaces remain
 * 100% organic.
 */

import * as fs from 'fs';
import * as path from 'path';
import { cache } from 'react';
import { roleMatches, roleScore, type RoleQuery } from './role-match';
import { taskMatches } from './search';
import type { Stack } from './stacks';
import type { Task } from './tasks';
import type { Agent } from './types';
import { joinList } from './utils';

export { roleMatches, roleScore, type RoleQuery };

export const ROLE_NAME_MAX = 40;
export const ROLE_SHORT_MAX = 20;
export const ROLE_PROVOCATION_MAX = 90;
export const ROLE_BLURB_MAX = 180;
export const ROLE_MIN_LISTINGS = 5;
export const ROLE_PAGE_SIZE = 18;
export const ROLE_OFFICIAL_SIZE = 8;
export const ROLE_RELATED_TASKS = 6;
export const ROLE_RELATED_STACKS = 3;

export interface Role extends RoleQuery {
  /** Zero-padded layer index ("01" .. "09") for the switchboard blueprint. */
  number: string;
  /** Compact pill/chip label ("Auth & Identity", "Testing & Evals"). */
  shortName: string;
  /** Sharp one-line thesis shown on /roles and /roles/[slug]. */
  provocation: string;
  /** Plain description of what tools in this layer do. */
  blurb: string;
  categories: string[];
  keywords: string[];
}

const FILE = path.join(process.cwd(), 'content', 'roles.json');

/** Every architectural role, in content/roles.json's order ("01" .. "09"). */
export const getRoles = cache((): Role[] =>
  fs.existsSync(FILE) ? (JSON.parse(fs.readFileSync(FILE, 'utf8')) as Role[]) : []
);

export function getRole(slug: string): Role | null {
  const clean = slug.trim().toLowerCase();
  return getRoles().find((r) => r.slug === clean) ?? null;
}

/**
 * The architectural roles that fit `agent`, strongest fit first (at most `max`).
 * Used on /agents/[slug] to show clickable role pills.
 */
export function rolesForAgent(agent: Agent, roles: readonly Role[] = getRoles(), max = 3): Role[] {
  return roles
    .map((role) => ({ role, score: roleScore(agent, role) }))
    .filter(({ role, score }) => score >= role.minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ role }) => role);
}

/** Plain-English explanation of how a role's listings are selected. */
export function roleExplanation(role: Role, categoryName: (slug: string) => string): string {
  const sampleKeywords = joinList(role.keywords.slice(0, 5), 'or');
  if (role.categories.length > 0) {
    const cats = joinList(role.categories.slice(0, 4).map(categoryName), 'or');
    const more = role.categories.length > 4 ? ` (+${role.categories.length - 4} more)` : '';
    return `Derived from listings in ${cats}${more} or mentioning ${sampleKeywords} (plus any listing tagged explicitly with this role).`;
  }
  return `Derived across every category from listings mentioning ${sampleKeywords} in their name, tags, description, or skills (plus explicit role overrides).`;
}

/** Tasks whose listings overlap most strongly with `role`. */
export function relatedTasksForRole(
  fits: Agent[],
  tasks: Task[],
  catalog: Agent[],
  n = ROLE_RELATED_TASKS
): { task: Task; fits: Agent[] }[] {
  const slugs = new Set(fits.map((a) => a.slug));
  return tasks
    .map((task) => {
      const taskFits = taskMatches(catalog, task);
      const shared = taskFits.filter((a) => slugs.has(a.slug)).length;
      const ratio = taskFits.length > 0 ? shared / Math.sqrt(slugs.size * taskFits.length) : 0;
      return { task, fits: taskFits, shared, ratio };
    })
    .filter(({ shared }) => shared >= 2)
    .sort((a, b) => b.ratio - a.ratio || b.shared - a.shared)
    .slice(0, n)
    .map(({ task, fits: taskFits }) => ({ task, fits: taskFits }));
}

export interface RoleStack {
  stack: Stack;
  shared: Agent[];
}

/** Stacks containing listings in this role, most shared listings first. */
export function relatedStacksForRole(fits: Agent[], stacks: Stack[], n = ROLE_RELATED_STACKS): RoleStack[] {
  const bySlug = new Map(fits.map((a) => [a.slug, a]));
  return stacks
    .map((stack) => ({ stack, shared: stack.items.flatMap((item) => bySlug.get(item.slug) ?? []) }))
    .filter(({ shared }) => shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length)
    .slice(0, n);
}

/** Validation checks for scripts/validate-content.ts. */
export function roleProblems(roles: Role[], published: Agent[], validCategorySlugs: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const slugs = new Set<string>();
  const numbers = new Set<string>();

  for (const role of roles) {
    if (slugs.has(role.slug)) problems.push(`duplicate role slug "${role.slug}"`);
    slugs.add(role.slug);
    if (numbers.has(role.number)) problems.push(`duplicate role number "${role.number}"`);
    numbers.add(role.number);

    for (const c of role.categories) {
      if (!validCategorySlugs.has(c)) problems.push(`role "${role.slug}": unknown category "${c}"`);
    }
    const seenKw = new Set<string>();
    for (const kw of role.keywords) {
      const key = kw.toLowerCase();
      if (seenKw.has(key)) problems.push(`role "${role.slug}": duplicate keyword "${kw}"`);
      seenKw.add(key);
    }

    const fits = roleMatches(published, role);
    if (fits.length < ROLE_MIN_LISTINGS) {
      problems.push(`role "${role.slug}" fits only ${fits.length} published listings (minimum ${ROLE_MIN_LISTINGS})`);
    }
  }

  return problems;
}
