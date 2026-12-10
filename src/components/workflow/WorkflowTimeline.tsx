import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { TimelineStep } from '@/lib/workflow-status';

function formatAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const STATE_TEXT = { done: 'selesai', current: 'tahap saat ini', upcoming: 'belum' } as const;

/** Horizontal stepper on wide screens, vertical list on narrow ones. */
export function WorkflowTimeline({ steps, className }: { steps: TimelineStep[]; className?: string }) {
  return (
    <ol className={cn('flex flex-col gap-4 sm:flex-row sm:gap-0', className)} aria-label="Riwayat alur formulir">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={step.key} className="relative flex gap-3 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
            {/* connector to the next step */}
            {!last && (
              <span
                aria-hidden
                className={cn(
                  'absolute left-3 top-7 h-[calc(100%-0.75rem)] w-0.5 sm:left-1/2 sm:top-3 sm:h-0.5 sm:w-full',
                  step.state === 'done' ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                step.state === 'done' && 'bg-emerald-500 text-white',
                step.state === 'current' && 'bg-white text-blue-700 ring-2 ring-blue-600 dark:bg-slate-950 dark:text-blue-300',
                step.state === 'upcoming' && 'bg-white text-slate-400 ring-2 ring-slate-200 dark:bg-slate-950 dark:ring-slate-700',
              )}
            >
              {step.state === 'done' ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
            </span>
            <div className="min-w-0 sm:px-2">
              <p
                className={cn(
                  'text-sm font-semibold',
                  step.state === 'upcoming' ? 'text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white',
                )}
              >
                {step.label}
                <span className="sr-only">, {STATE_TEXT[step.state]}</span>
              </p>
              {step.detail && <p className="text-xs text-slate-500 dark:text-slate-400">{step.detail}</p>}
              {step.at && step.state === 'done' && (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  <time dateTime={step.at}>{formatAt(step.at)}</time>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
