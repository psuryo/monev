import React from 'react';
import Link from 'next/link';
import { CalendarCog, CircleCheck, ClipboardCheck, FilePen, UserPlus, Users } from 'lucide-react';
import { EmptyState, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { ActionItem, ActionKind } from '@/lib/dashboard-tasks';

const ICONS: Record<ActionKind, typeof Users> = {
  draft: FilePen,
  consult: Users,
  review: ClipboardCheck,
  assign: UserPlus,
  setup: CalendarCog,
};

export function ActionItems({
  items,
  loading,
  periodLabel,
}: {
  items: ActionItem[];
  loading: boolean;
  periodLabel?: string;
}) {
  return (
    <section aria-labelledby="actions-title">
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <h2 id="actions-title" className="font-display text-xl font-semibold text-ink">
          {loading || items.length === 0 ? 'Perlu tindakan' : `${items.length} hal perlu tindakan`}
        </h2>
        {periodLabel && <p className="text-sm text-ink-soft">Periode {periodLabel}</p>}
      </div>
      {loading ? (
        <div className="space-y-px overflow-hidden rounded-2xl border border-rule" role="status" aria-label="Memuat daftar tugas">
          {[0, 1, 2].map(i => (
            <div key={i} className="space-y-2 bg-white px-5 py-4 dark:bg-slate-950">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-rule bg-white dark:bg-slate-950">
          <EmptyState
            icon={CircleCheck}
            title="Tidak ada yang menunggu Anda"
            description="Semua formulir, tinjauan soal, dan perwalian di periode ini sudah tercatat."
            className="py-10"
          />
        </div>
      ) : (
        <ul className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-white dark:bg-slate-950">
          {items.map(item => {
            const Icon = ICONS[item.kind];
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group relative flex items-start gap-4 py-4 pl-6 pr-4 transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-form sm:items-center sm:pr-5"
                >
                  <span
                    className={cn('absolute inset-y-3 left-0 w-1 rounded-r', item.tone === 'warning' ? 'bg-wait' : 'bg-form')}
                    aria-hidden
                  />
                  <Icon className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    {item.description && <p className="mt-0.5 text-sm text-ink-soft sm:truncate">{item.description}</p>}
                    <span className="mt-1.5 inline-block text-sm font-semibold text-form sm:hidden">{item.cta}</span>
                  </div>
                  <span className="hidden shrink-0 text-sm font-semibold text-form group-hover:underline sm:inline">{item.cta}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
