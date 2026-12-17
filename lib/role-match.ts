/**
 * Pure, client-safe role matching engine (no `fs` imports) so both `lib/roles.ts`
 * and `lib/search.ts` can use it with zero circular dependencies.
 */

import type { Agent } from './types';

export interface RoleQuery {
  slug: string;
  name: string;
  categories: readonly string[];
  keywords: readonly string[];
  minScore: number;
}

const regexCache = new Map<string, RegExp>();

function keywordRegex(keyword: string): RegExp {
  let re = regexCache.get(keyword);
  if (!re) {
    const escaped = keyword
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\s+/g, '[\\s-]+');
    re = new RegExp(`\\b${escaped}\\b`, 'i');
    regexCache.set(keyword, re);
  }
  return re;
}

/**
 * Deterministic fit score for `agent` against `role`.
 * If `agent.roles` is explicitly populated on the listing JSON, that override
 * is authoritative (1000 when listed, 0 otherwise).
 */
export function roleScore(agent: Agent, role: RoleQuery): number {
  if (Array.isArray(agent.roles) && agent.roles.length > 0) {
    return agent.roles.includes(role.slug) ? 1000 : 0;
  }

  const name = agent.name.toLowerCase();
  const desc = agent.description.toLowerCase();
  const tags = (agent.tags ?? []).join(' ').toLowerCase();
  const skills = (agent.skills ?? [])
    .filter((s) => s && typeof s === 'object' && s.name && s.description)
    .map((s) => `${s.name} ${s.description}`.toLowerCase())
    .join(' ');

  let pts = 0;
  for (const kw of role.keywords) {
    const re = keywordRegex(kw);
    if (re.test(name)) pts += 4;
    if (re.test(tags)) pts += 3;
    if (re.test(desc)) pts += 2;
    if (skills && re.test(skills)) pts += 1;
  }
  if (agent.categories.some((c) => role.categories.includes(c.slug))) {
    pts += 4;
  }
  return pts;
}

const roleResults = new WeakMap<Agent[], Map<string, Agent[]>>();

/**
 * Listings matching `role`, strongest fit first; ties keep incoming catalog order
 * (so passing `organicOrder(agents)` yields a 100% organic ranking).
 */
export function roleMatches(agents: Agent[], role: RoleQuery): Agent[] {
  let byRole = roleResults.get(agents);
  if (!byRole) roleResults.set(agents, (byRole = new Map()));
  const known = byRole.get(role.slug);
  if (known) return known;

  const matched = agents
    .map((agent) => ({ agent, score: roleScore(agent, role) }))
    .filter(({ score }) => score >= role.minScore)
    .sort((a, b) => b.score - a.score)
    .map(({ agent }) => agent);

  byRole.set(role.slug, matched);
  return matched;
}
