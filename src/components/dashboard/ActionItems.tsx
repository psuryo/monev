import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarCog, ClipboardCheck, FilePen, PartyPopper, UserPlus, Users } from 'lucide-react';
import { Card, CardHeader, EmptyState, Skeleton, StatusBadge, buttonClasses } from '@/components/ui';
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
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            Perlu tindakan
            {!loading && items.length > 0 && <StatusBadge tone="warning">{items.length}</StatusBadge>}
          </span>
        }
        description={periodLabel ? `Untuk periode ${periodLabel}` : undefined}
      />
      {loading ? (
        <div className="space-y-4 p-5" role="status" aria-label="Memuat daftar tugas">
          {[0, 1, 2].map(i => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="Semua beres"
          description="Tidak ada formulir, tinjauan, atau perwalian yang menunggu Anda di periode ini."
          className="py-10"
        />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map(item => {
            const Icon = ICONS[item.kind];
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none dark:hover:bg-slate-900 dark:focus-visible:bg-slate-900"
                >
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      item.tone === 'warning'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                        : 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                    {item.description && (
                      <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
                    )}
                  </div>
                  <span
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'hidden shrink-0 group-hover:border-blue-300 group-hover:text-blue-700 sm:inline-flex dark:group-hover:text-blue-300',
                    })}
                  >
                    {item.cta}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 sm:hidden" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
