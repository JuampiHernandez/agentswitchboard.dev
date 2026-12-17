import Link from '@/components/Link';
import type { Metadata, ResolvingMetadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { RoleBlueprint, type RoleSummaryRow } from '@/components/RoleBlueprint';
import { getOrganicAgents } from '@/lib/catalog';
import { pageMetadata } from '@/lib/metadata';
import { getRoles, roleMatches } from '@/lib/roles';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://agentswitchboard.dev';

async function loadRows(): Promise<{ totalAgents: number; rows: RoleSummaryRow[] }> {
  const catalog = await getOrganicAgents();
  const rows = getRoles().map((role) => {
    const fits = roleMatches(catalog, role);
    return {
      role,
      count: fits.length,
      officialCount: fits.filter((a) => a.official).length,
      mcpCount: fits.filter((a) => a.accessMethods.includes('mcp')).length,
      sampleIcons: fits
        .filter((a): a is typeof a & { iconUrl: string } => Boolean(a.iconUrl))
        .slice(0, 5)
        .map((a) => ({ slug: a.slug, name: a.name, iconUrl: a.iconUrl })),
    };
  });
  return { totalAgents: catalog.length, rows };
}

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const { totalAgents, rows } = await loadRows();
  return pageMetadata(
    {
      title: 'Agent Stack Roles — The 9 Layers of a Production Agent',
      description: `Stop shopping by buzzwords. Browse ${totalAgents} AI agents, MCP servers, and tools separated by architectural role: Authorization, Testing & Evals, Guardrails, Sandboxes, Memory, Observability, Orchestration, Agents, and Connectors (${rows.length} layers).`,
      path: '/roles',
    },
    parent
  );
}

const inlineLink =
  'font-semibold text-[var(--dir-ink)] underline decoration-1 underline-offset-2 hover:decoration-2';

export default async function RolesPage() {
  const { totalAgents, rows } = await loadRows();

  const listSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Agent Stack Roles',
    description: 'The 9 architectural roles of a production AI agent stack.',
    url: `${BASE_URL}/roles`,
    numberOfItems: rows.length,
    itemListElement: rows.map(({ role }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${role.number}. ${role.name}`,
      url: `${BASE_URL}/roles/${role.slug}`,
    })),
  };

  return (
    <>
      <JsonLd schema={listSchema} />

      {/* ── Human view ─────────────────────────────────────────────── */}
      <div className="human-only container-wide section font-[family-name:var(--font-display)] text-[var(--dir-ink)]">
        <div className="mb-8 max-w-4xl border-b-[3px] border-[var(--dir-ink)]! pb-6">
          <p className="mono mb-2 inline-block bg-[var(--dir-yellow)] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--dir-on-yellow)]">
            Switchboard Architecture · {rows.length} Layers
          </p>
          <h1 className="mb-3 text-4xl font-extrabold leading-[0.95] tracking-[-0.025em] sm:text-6xl">
            Every Production Agent Needs 9 Roles. Most Teams Only Ship One.
          </h1>
          <p className="max-w-3xl text-lg leading-relaxed text-[var(--dir-muted)] sm:text-xl">
            Categories tell you the industry. <strong className="text-[var(--dir-ink)]">Roles</strong> tell you what
            part of the agent control plane a tool actually owns &mdash; from authorization and testing to sandboxes,
            guardrails, and observability across {totalAgents.toLocaleString()} verified listings.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
            <Link href="/browse" className={inlineLink}>
              Filter by role in Browse →
            </Link>
            <Link href="/tasks" className={inlineLink}>
              Or browse by job (/tasks) →
            </Link>
            <Link href="/stacks" className={inlineLink}>
              See assembled stacks →
            </Link>
          </div>
        </div>

        <RoleBlueprint rows={rows} variant="grid" />

        {/* Sponsor conversion block */}
        <section
          aria-labelledby="own-a-layer"
          className="mt-10 border-[3px] border-[var(--dir-ink)]! bg-[var(--dir-bar-bg)] p-6 text-[var(--dir-bar-fg)] sm:p-8"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="mono inline-block bg-[var(--dir-yellow)] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-[var(--dir-on-yellow)]">
                For tool makers &amp; dev-tool teams
              </p>
              <h2 id="own-a-layer" className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
                Own your layer of the switchboard.
              </h2>
              <p className="mt-2 text-[16px] leading-relaxed text-[#cccccc]">
                Building in Authorization, Testing &amp; Evals, Guardrails, or Sandboxes? A Sponsored slot pins your
                tool first (clearly labeled) on every matching Role page, Browse-by-role view, the homepage Sponsored
                slot, and weekly drops &mdash; starting at $29/week. AI-assistant and MCP answers always stay 100%
                organic.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/advertise#request-slot"
                className="inline-flex min-h-12 items-center bg-[var(--dir-yellow)] px-5 py-3 text-[16px] font-extrabold text-[var(--dir-on-yellow)] no-underline hover:underline"
              >
                Sponsor a role from $29/wk →
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ── Agent view (100% organic) ──────────────────────────────── */}
      <div className="agent-only">
        <div className="container-wide max-w-4xl py-10">
          <div className="mb-6">
            <div className="agent-accent mb-1 text-base font-bold">/roles — {rows.length} architectural roles</div>
            <div className="agent-dim text-xs">
              JSON API: <Link href="/api/roles">/api/roles</Link> · Filter listings:{' '}
              <Link href="/api/agents?role=authorization">/api/agents?role=&lt;slug&gt;</Link> (100% organic)
            </div>
          </div>
          {rows.map(({ role, count, officialCount }) => (
            <Link key={role.slug} href={`/roles/${role.slug}`} className="agent-row no-underline hover:underline">
              <span className="agent-accent">
                {role.number} {role.slug}
              </span>
              <span className="agent-dim">{role.name}</span>
              <span className="agent-dim">
                {count} tools · {officialCount} official
              </span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
