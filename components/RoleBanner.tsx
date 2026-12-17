import Link from '@/components/Link';
import { X } from 'lucide-react';
import { FILTER_BASE, FILTER_OFF } from '@/components/filter-chip';
import type { Role } from '@/lib/roles';

/**
 * Editorial banner shown on /browse?role=<slug> explaining the architectural
 * layer, linking to its dedicated /roles/<slug> guide, and offering one-click removal.
 */
export function RoleBanner({ role, explanation, removeHref }: { role: Role; explanation: string; removeHref: string }) {
  return (
    <section aria-label="Stack Role" data-role={role.slug} className="mb-6 border-[3px] border-[var(--dir-ink)]! px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="mono text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--dir-muted)]">
            Stack Role · Layer {role.number} / 09
          </p>
          <p className="text-2xl font-extrabold leading-tight wrap-break-word">{role.name}</p>
        </div>
        <Link href={removeHref} data-remove-role className={`${FILTER_BASE} ${FILTER_OFF} no-underline`}>
          <X className="w-3.5 h-3.5" aria-hidden />
          Remove role
        </Link>
      </div>
      <p className="mt-1 text-[16px] font-bold leading-snug">{role.provocation}</p>
      <p className="mt-1 text-[15px] leading-snug text-[var(--dir-muted)]">
        {explanation} Featured and Sponsored ones come first, labeled.{' '}
        <Link href={`/roles/${role.slug}`} className="font-bold whitespace-nowrap text-[var(--dir-ink)]">
          Open role blueprint →
        </Link>
      </p>
    </section>
  );
}
