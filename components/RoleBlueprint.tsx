import Link from '@/components/Link';
import { AgentIcon } from '@/components/AgentIcon';
import type { Role } from '@/lib/roles';
import type { Agent } from '@/lib/types';

export interface RoleSummaryRow {
  role: Role;
  count: number;
  officialCount: number;
  mcpCount: number;
  sampleIcons: Pick<Agent, 'slug' | 'name' | 'iconUrl'>[];
}

/**
 * The Switchboard 9-Role Architecture Blueprint.
 *
 * - `variant="grid"` renders the full high-contrast editorial cards on /roles.
 * - `variant="strip"` renders a dense, provocative 9-layer blueprint on the homepage.
 */
export function RoleBlueprint({
  rows,
  variant = 'grid',
}: {
  rows: RoleSummaryRow[];
  variant?: 'grid' | 'strip';
}) {
  if (variant === 'strip') {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ role, count, officialCount, sampleIcons }) => (
          <Link
            key={role.slug}
            href={`/roles/${role.slug}`}
            className="group flex flex-col justify-between gap-2 border-2 border-[var(--dir-ink)]! bg-[var(--dir-paper)] p-3 text-[var(--dir-ink)] no-underline transition-colors hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)]"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="mono inline-block bg-[var(--dir-ink)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--dir-paper)] group-hover:bg-[var(--dir-on-yellow)] group-hover:text-[var(--dir-yellow)]">
                  {role.number}
                </span>
                <span className="mono text-[12px] font-bold tabular-nums opacity-80">
                  {count} tools{officialCount > 0 ? ` · ${officialCount} official` : ''}
                </span>
              </div>
              <h3 className="mt-1.5 text-[18px] font-extrabold leading-tight group-hover:underline">
                {role.name}
              </h3>
              <p className="mt-0.5 text-[14px] leading-snug text-[var(--dir-muted)] group-hover:text-[var(--dir-on-yellow)]">
                {role.provocation}
              </p>
            </div>
            {sampleIcons.length > 0 && (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  {sampleIcons.slice(0, 4).map((a) => (
                    <AgentIcon key={a.slug} name={a.name} iconUrl={a.iconUrl} size={20} />
                  ))}
                </div>
                <span className="mono text-[12px] font-bold" aria-hidden="true">
                  Inspect →
                </span>
              </div>
            )}
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {rows.map(({ role, count, officialCount, mcpCount, sampleIcons }) => (
        <article
          key={role.slug}
          className="flex flex-col justify-between border-[3px] border-[var(--dir-ink)]! bg-[var(--dir-paper)] p-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--dir-rule)] pb-2.5">
              <span className="mono bg-[var(--dir-yellow)] px-2 py-0.5 text-[12px] font-extrabold tracking-[0.08em] text-[var(--dir-on-yellow)]">
                LAYER {role.number}
              </span>
              <span className="mono text-[12px] font-bold tabular-nums text-[var(--dir-muted)]">
                {count} tools · {officialCount} official
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-extrabold leading-tight">
              <Link
                href={`/roles/${role.slug}`}
                className="text-[var(--dir-ink)] no-underline hover:underline"
              >
                {role.name}
              </Link>
            </h2>

            <p className="mt-1.5 text-[16px] font-bold leading-snug text-[var(--dir-ink)]">
              &ldquo;{role.provocation}&rdquo;
            </p>

            <p className="mt-2 text-[15px] leading-relaxed text-[var(--dir-muted)]">{role.blurb}</p>
          </div>

          <div className="mt-4 border-t border-[var(--dir-rule)] pt-3">
            {sampleIcons.length > 0 && (
              <div className="mb-3 flex items-center gap-1.5">
                {sampleIcons.slice(0, 5).map((a) => (
                  <Link key={a.slug} href={`/agents/${a.slug}`} title={a.name}>
                    <AgentIcon name={a.name} iconUrl={a.iconUrl} size={24} />
                  </Link>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <Link
                href={`/roles/${role.slug}`}
                className="font-extrabold text-[var(--dir-ink)] underline decoration-2 underline-offset-2 hover:bg-[var(--dir-yellow)] hover:text-[var(--dir-on-yellow)] hover:no-underline px-1 -mx-1"
              >
                Open layer ({count}) →
              </Link>
              {mcpCount > 0 && (
                <Link
                  href={`/browse?role=${role.slug}&access=mcp`}
                  className="mono text-[12px] font-bold text-[var(--dir-muted)] no-underline hover:text-[var(--dir-ink)] hover:underline"
                >
                  {mcpCount} MCP →
                </Link>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
