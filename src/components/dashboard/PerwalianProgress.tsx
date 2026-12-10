import React from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { Card, CardHeader, EmptyState, Skeleton, buttonClasses } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { StageProgress } from '@/lib/dashboard-tasks';

/** Per-stage share of the lecturer's advisees who have had their perwalian this period. */
export function PerwalianProgress({
  progress,
  loading,
  adviseeCount,
}: {
  progress: StageProgress[];
  loading: boolean;
  adviseeCount: number;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Progres perwalian"
        description={loading ? undefined : `${adviseeCount} mahasiswa bimbingan`}
        actions={
          <Link href="/perwalian/monitoring" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            Detail
          </Link>
        }
      />
      {loading ? (
        <div className="space-y-5 p-5" aria-hidden>
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      ) : adviseeCount === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Belum ada mahasiswa bimbingan"
          description="Ambil mahasiswa dari pool untuk mulai mencatat perwalian."
          action={
            <Link href="/perwalian" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
              Kelola mahasiswa
            </Link>
          }
          className="py-8"
        />
      ) : (
        <ul className="space-y-4 p-5">
          {progress.map(stage => {
            const pct = stage.total === 0 ? 0 : Math.round((stage.done / stage.total) * 100);
            const complete = stage.done === stage.total;
            return (
              <li key={stage.key}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{stage.label}</span>
                  <span className={cn('tabular-nums', complete ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400')}>
                    {stage.done}/{stage.total}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  role="progressbar"
                  aria-label={`Perwalian ${stage.label}`}
                  aria-valuenow={stage.done}
                  aria-valuemin={0}
                  aria-valuemax={stage.total}
                >
                  <div
                    className={cn('h-full rounded-full transition-[width] duration-500', complete ? 'bg-emerald-500' : 'bg-blue-600')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
