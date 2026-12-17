import Link from '@/components/Link';
import { notFound } from 'next/navigation';
import type { Metadata, ResolvingMetadata } from 'next';
import { AgentCard } from '@/components/AgentCard';
import { AgentIcon } from '@/components/AgentIcon';
import { JsonLd } from '@/components/JsonLd';
import { TaskRow } from '@/components/TaskRow';
import { getAllCategories, getOrganicAgents } from '@/lib/catalog';
import { compareHref } from '@/lib/compare-link';
import { pageMetadata } from '@/lib/metadata';
import { PROMOTED_NOTE, promotedFirst, today } from '@/lib/promoted';
import {
  ROLE_OFFICIAL_SIZE,
  ROLE_PAGE_SIZE,
  getRole,
  getRoles,
  relatedStacksForRole,
  relatedTasksForRole,
  roleExplanation,
  roleMatches,
} from '@/lib/roles';
import { getStacks, stacksInOrder } from '@/lib/stacks';
import { getTasks } from '@/lib/tasks';
import { pluralize } from '@/lib/utils';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://agentswitchboard.dev';

export const dynamicParams = false;

export function generateStaticParams() {
  return getRoles().map((r) => ({ slug: r.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

async function load(slug: string) {
  const role = getRole(slug);
  if (!role) return null;
  const catalog = await getOrganicAgents();
  return { role, catalog, fits: roleMatches(catalog, role) };
}

export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return { title: 'Role Not Found' };
  const { role, fits } = found;
  const officialCount = fits.filter((a) => a.official).length;
  return pageMetadata(
    {
      title: `${role.name} — AI Agent Stack Role ${role.number}`,
      description: `${role.provocation} ${fits.length} AI agents, MCP servers, and tools for ${role.name}${officialCount > 0 ? ` (${officialCount} Official)` : ''}.`,
      path: `/roles/${role.slug}`,
    },
    parent
  );
}

const inlineLink =
  'font-semibold text-[var(--dir-ink)] underline decoration-1 underline-offset-2 hover:decoration-2';

export default async function RoleDetailPage({ params }: Props) {
  const found = await load((await params).slug);
  if (!found) notFound();

  const { role, catalog, fits } = found;
  const categories = await getAllCategories();
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

  // Website view shows promoted (Featured/Sponsored) matches first, labeled;
  // /api/roles/<slug>, /api/agents?role=, and the agent-only view stay 100% organic.
  const day = today();
  const ordered = promotedFirst(fits, day);
  const topFits = ordered.slice(0, ROLE_PAGE_SIZE);
  const official = ordered.filter((a) => a.official);
  const mcpCount = fits.filter((a) => a.accessMethods.includes('mcp')).length;
  const top3CompareSlugs = fits.slice(0, 3).map((a) => a.slug);
  const compareUrl = top3CompareSlugs.length >= 2 ? compareHref(top3CompareSlugs) : null;

  const allRoles = getRoles();
  const currentIdx = allRoles.findIndex((r) => r.slug === role.slug);
  const prevRole = allRoles[(currentIdx - 1 + allRoles.length) % allRoles.length];
  const nextRole = allRoles[(currentIdx + 1) % allRoles.length];
  const relatedTasks = relatedTasksForRole(fits, getTasks(), catalog);
  const stacks = relatedStacksForRole(fits, stacksInOrder(getStacks()));

  const browseHref = `/browse?role=${role.slug}`;
  const browseMcpHref = `/browse?role=${role.slug}&access=mcp`;

  const listSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${role.name} — Agent Stack Role ${role.number}`,
    description: `${role.provocation} ${role.blurb}`,
    url: `${BASE_URL}/roles/${role.slug}`,
    numberOfItems: topFits.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement: topFits.map((agent, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: agent.name,
      url: `${BASE_URL}/agents/${agent.slug}`,
    })),
  };

  return (
    <>
      <JsonLd schema={listSchema} />

      {/* ── Human view ─────────────────────────────────────────────── */}
      <div className="human-only container-wide section font-[family-name:var(--font-display)] text-[var(--dir-ink)]">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-8 border-b-[3px] border-[var(--dir-ink)]! pb-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Link
                href="/roles"
                className="mono bg-[var(--dir-yellow)] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-[var(--dir-on-yellow)] no-underline hover:underline"
              >
                Stack Role · Layer {role.number} / 09
              </Link>
              <span className="mono text-[13px] font-bold text-[var(--dir-muted)]">
                {fits.length} {pluralize(fits.length, 'tool')}
                {official.length > 0 && ` · ${official.length} official`}
                {mcpCount > 0 && ` · ${mcpCount} MCP`}
              </span>
            </div>

            <h1 className="mb-3 text-4xl font-extrabold leading-[0.95] tracking-[-0.025em] sm:text-5xl">
              {role.name}
            </h1>

            <p className="mb-3 border-l-4 border-[var(--dir-yellow)] pl-4 text-xl font-extrabold leading-snug sm:text-2xl">
              &ldquo;{role.provocation}&rdquo;
            </p>

            <p className="max-w-3xl text-[17px] leading-relaxed text-[var(--dir-muted)]">{role.blurb}</p>

            <p className="mt-2 text-[14px] text-[var(--dir-muted)]">
              {roleExplanation(role, categoryName)} {PROMOTED_NOTE}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-[15px]">
              <Link
                href={browseHref}
                className="inline-flex min-h-10 items-center border-2 border-[var(--dir-ink)]! bg-[var(--dir-ink)] px-3.5 py-1.5 font-bold text-[var(--dir-paper)] no-underline hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)]"
              >
                Filter all {fits.length} in Browse →
              </Link>
              {mcpCount > 0 && (
                <Link
                  href={browseMcpHref}
                  className="inline-flex min-h-10 items-center border-2 border-[var(--dir-ink)]! px-3.5 py-1.5 font-bold text-[var(--dir-ink)] no-underline hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)]"
                >
                  MCP servers only ({mcpCount}) →
                </Link>
              )}
              {compareUrl && (
                <Link
                  href={compareUrl}
                  className="inline-flex min-h-10 items-center border-2 border-[var(--dir-ink)]! px-3.5 py-1.5 font-bold text-[var(--dir-ink)] no-underline hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)]"
                >
                  Compare top 3 side by side →
                </Link>
              )}
            </div>
          </div>

          {/* Top tools in this role */}
          <section aria-labelledby="top-tools" className="mb-10">
            <h2 id="top-tools" className="dir-bar mb-4">
              Top {role.shortName} tools{' '}
              <span className="dir-bar-count">
                · showing {topFits.length} of {fits.length}
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2 lg:grid-cols-3">
              {topFits.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
            {fits.length > topFits.length && (
              <div className="mt-6">
                <Link href={browseHref} className={`${inlineLink} text-[16px]`}>
                  See all {fits.length} {role.name} tools in Browse →
                </Link>
              </div>
            )}
          </section>

          {/* Official vendor picks */}
          {official.length > 0 && (
            <section aria-labelledby="official-picks" className="mb-10">
              <h2 id="official-picks" className="dir-bar mb-3">
                Official first-party tools <span className="dir-bar-count">· {official.length}</span>
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {official.slice(0, ROLE_OFFICIAL_SIZE).map((agent) => (
                  <Link
                    key={agent.slug}
                    href={`/agents/${agent.slug}`}
                    className="flex items-center gap-2.5 border border-[var(--dir-ink)]! p-2.5 text-[var(--dir-ink)] no-underline hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)]"
                  >
                    <AgentIcon name={agent.name} iconUrl={agent.iconUrl} size={24} />
                    <span className="min-w-0 truncate font-bold">{agent.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Sponsor CTA tailored to this exact role */}
          <section
            aria-labelledby="sponsor-this-role"
            className="mb-10 border-[3px] border-[var(--dir-ink)]! bg-[var(--dir-bar-bg)] p-5 text-[var(--dir-bar-fg)] sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <p className="mono text-[12px] font-extrabold uppercase tracking-[0.1em] text-[var(--dir-yellow)]">
                  Sponsor Layer {role.number} · {role.name}
                </p>
                <h2 id="sponsor-this-role" className="mt-1 text-xl font-extrabold sm:text-2xl">
                  Put your {role.shortName} tool first on this page.
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#cccccc]">
                  Sponsored listings appear first (clearly labeled) on this role page, on{' '}
                  <code className="text-[var(--dir-bar-fg)]">/browse?role={role.slug}</code>, and in the homepage
                  Sponsored slot from $29/week. AI-assistant and MCP answers stay 100% organic.
                </p>
              </div>
              <Link
                href="/advertise#request-slot"
                className="inline-flex min-h-11 shrink-0 items-center bg-[var(--dir-yellow)] px-4 py-2 text-[15px] font-extrabold text-[var(--dir-on-yellow)] no-underline hover:underline"
              >
                Request Sponsored slot →
              </Link>
            </div>
          </section>

          {/* Related tasks & stacks */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {relatedTasks.length > 0 && (
              <section aria-labelledby="related-tasks">
                <h2 id="related-tasks" className="dir-bar mb-2">
                  Related tasks
                </h2>
                <ul>
                  {relatedTasks.map((row) => (
                    <TaskRow key={row.task.slug} {...row} />
                  ))}
                </ul>
              </section>
            )}

            {stacks.length > 0 && (
              <section aria-labelledby="related-stacks">
                <h2 id="related-stacks" className="dir-bar mb-2">
                  Stacks using this role
                </h2>
                <ul className="divide-y divide-[var(--dir-rule)]">
                  {stacks.map(({ stack, shared }) => (
                    <li key={stack.slug} className="py-3">
                      <Link href={`/stacks/${stack.slug}`} className="font-extrabold text-[var(--dir-ink)] hover:underline">
                        {stack.title}
                      </Link>
                      <p className="mt-0.5 text-[14px] text-[var(--dir-muted)]">{stack.promise}</p>
                      <p className="mono mt-1 text-[12px] text-[var(--dir-muted)]">
                        Uses {shared.map((a) => a.name).join(', ')}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Layer navigation */}
          <nav
            aria-label="Adjacent stack roles"
            className="mt-10 flex flex-wrap items-baseline justify-between gap-4 border-t-[3px] border-[var(--dir-ink)]! pt-4 text-[15px] font-bold"
          >
            <Link href={`/roles/${prevRole.slug}`} className="text-[var(--dir-ink)] no-underline hover:underline">
              ← Layer {prevRole.number}: {prevRole.shortName}
            </Link>
            <Link href="/roles" className="text-[var(--dir-muted)] no-underline hover:text-[var(--dir-ink)] hover:underline">
              All 9 roles
            </Link>
            <Link href={`/roles/${nextRole.slug}`} className="text-[var(--dir-ink)] no-underline hover:underline">
              Layer {nextRole.number}: {nextRole.shortName} →
            </Link>
          </nav>
        </div>
      </div>

      {/* ── Agent view (100% organic) ──────────────────────────────── */}
      <div className="agent-only">
        <div className="container-wide max-w-4xl py-10">
          <div className="mb-6">
            <div className="agent-accent mb-1 text-base font-bold">
              role {role.number}: {role.slug} — {role.name}
            </div>
            <div className="agent-dim text-xs">
              {role.provocation} · {fits.length} tools · {official.length} official · JSON:{' '}
              <Link href={`/api/roles/${role.slug}`}>/api/roles/{role.slug}</Link> (100% organic)
            </div>
          </div>
          {fits.slice(0, 60).map((agent) => (
            <Link key={agent.id} href={`/agents/${agent.slug}`} className="agent-row no-underline hover:underline">
              <span className="agent-accent">{agent.slug}</span>
              <span className="agent-dim">{agent.categories[0]?.slug ?? '—'}</span>
              <span className="agent-dim">{agent.accessMethods.join('+') || '—'}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
