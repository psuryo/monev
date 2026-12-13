import React, { useMemo } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { buttonClasses } from '@/components/ui';
import { stageToNudge, type StageProgress } from '@/lib/dashboard-tasks';
import type { Mahasiswa } from '@/types/monev';

/**
 * The semester's four perwalian stages as a register: one square per advisee,
 * filled once that student's session for the stage is on a submitted form.
 */
export function SemesterRegister({
  progress,
  advisees,
  loading,
}: {
  progress: StageProgress[];
  advisees: Mahasiswa[];
  loading: boolean;
}) {
  // A stable order so the same student sits in the same square in every stage.
  const roster = useMemo(
    () => [...advisees].sort((a, b) => (a.nrp || '').localeCompare(b.nrp || '')),
    [advisees],
  );
  const current = useMemo(() => stageToNudge(progress), [progress]);

  return (
    <section aria-labelledby="register-title" className="rounded-2xl border border-rule bg-white dark:bg-slate-950">
      <div className="flex flex-col gap-2 px-5 pt-5 sm:flex-row sm:items-baseline sm:justify-between sm:px-6">
        <div>
          <h2 id="register-title" className="font-display text-xl font-semibold text-ink">
            Perwalian semester ini
          </h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {loading
              ? 'Memuat mahasiswa bimbingan…'
              : roster.length === 0
              ? 'Anda belum memiliki mahasiswa bimbingan.'
              : `Satu kotak untuk setiap mahasiswa bimbingan (${roster.length}). Kotak terisi berarti perwaliannya sudah tercatat.`}
          </p>
        </div>
        <Link href="/perwalian/monitoring" className={buttonClasses({ variant: 'ghost', size: 'sm', className: 'self-start' })}>
          Lihat per mahasiswa
        </Link>
      </div>

      {loading ? (
        <ol className="grid gap-px p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map(i => (
            <li key={i} className="space-y-3 p-4">
              <div className="h-4 w-24 animate-pulse rounded bg-cell" />
              <div className="h-16 animate-pulse rounded bg-cell" />
            </li>
          ))}
        </ol>
      ) : roster.length === 0 ? (
        <div className="px-5 pb-6 pt-4 sm:px-6">
          <Link href="/perwalian" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            Ambil mahasiswa bimbingan
          </Link>
        </div>
      ) : (
        <ol className="mt-4 grid border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
          {progress.map((stage, i) => {
            const missing = new Set(stage.missingIds);
            const complete = stage.total > 0 && stage.done === stage.total;
            const isCurrent = current?.key === stage.key;
            return (
              <li
                key={stage.key}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'relative border-rule px-5 py-5 sm:px-6',
                  // Dividers between columns at each breakpoint.
                  i > 0 && 'border-t sm:border-t-0',
                  i % 2 === 1 && 'sm:border-l',
                  i >= 2 && 'sm:border-t lg:border-t-0',
                  i > 0 && 'lg:border-l',
                  isCurrent && 'bg-paper',
                )}
              >
                {isCurrent && <span className="absolute inset-x-0 top-0 h-0.5 bg-form" aria-hidden />}
                <div className="flex items-baseline gap-3">
                  <span
                    className={cn(
                      'font-display text-4xl font-bold leading-none tabular-nums',
                      complete ? 'text-done' : isCurrent ? 'text-form' : 'text-ink-soft/50',
                    )}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-ink">{stage.label}</h3>
                    <p className={cn('text-sm tabular-nums', complete ? 'font-medium text-done' : 'text-ink-soft')}>
                      {complete
                        ? 'Lengkap'
                        : isCurrent
                        ? `${stage.done} dari ${stage.total}, sedang berjalan`
                        : `${stage.done} dari ${stage.total}`}
                    </p>
                  </div>
                </div>

                <div
                  role="img"
                  className="mt-5 flex flex-wrap gap-1"
                  aria-label={`${stage.label}: ${stage.done} dari ${stage.total} mahasiswa sudah perwalian`}
                >
                  {roster.map((m, j) => {
                    const done = !missing.has(m.id);
                    return (
                      <span
                        key={m.id}
                        title={`${m.nama} (${m.nrp}): ${done ? 'sudah' : 'belum'}`}
                        className={cn(
                          'h-4 w-4 rounded-[3px]',
                          done
                            ? cn('register-cell-done', complete ? 'bg-done' : 'bg-ink')
                            : isCurrent
                            ? 'border border-dashed border-ink-soft/60'
                            : 'bg-cell',
                        )}
                        style={done ? ({ '--d': `${i * 180 + j * 14}ms` } as React.CSSProperties) : undefined}
                      />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
