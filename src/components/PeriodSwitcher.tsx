'use client';

import React from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatPeriod, usePeriod } from './PeriodProvider';

/** Header control that sets the academic period for every page. */
export function PeriodSwitcher({ className }: { className?: string }) {
  const { periods, period, periodId, setPeriodId, loading } = usePeriod();

  if (loading && periods.length === 0) {
    return <div className={cn('h-9 w-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800', className)} aria-hidden />;
  }
  if (periods.length === 0) return null;

  const notActive = period && !period.is_active;

  return (
    <label
      className={cn(
        'relative flex h-9 items-center gap-2 rounded-xl border pl-2.5 pr-7 text-sm font-semibold transition-colors',
        'focus-within:ring-2 focus-within:ring-blue-500',
        notActive
          ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
        className,
      )}
      title={notActive ? 'Anda sedang melihat periode yang bukan periode aktif' : 'Periode akademik yang ditampilkan'}
    >
      <CalendarDays className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
      <span className="sr-only">Periode akademik</span>
      <select
        value={periodId}
        onChange={e => setPeriodId(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {periods.map(ta => (
          <option key={ta.id} value={ta.id}>
            {formatPeriod(ta)}
            {ta.is_active ? ' (aktif)' : ''}
          </option>
        ))}
      </select>
      <span className="whitespace-nowrap" aria-hidden>
        {period ? formatPeriod(period) : 'Pilih periode'}
      </span>
      {period?.is_active && (
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden title="Periode aktif" />
      )}
      <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 opacity-60" aria-hidden />
    </label>
  );
}
