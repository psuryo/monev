'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui';

function relative(ts: number, now: number): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 10) return 'baru saja';
  if (s < 60) return `${s} detik lalu`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} menit lalu`;
  return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export interface FormSaveBarProps {
  dirty: boolean;
  saving: boolean;
  autosavedAt: number | null;
  progress: { done: number; total: number };
  secondaryLabel: string;
  onSecondary: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  disabled?: boolean;
}

/** Fixed bottom bar: save state on the left, save draft and review/submit on the right. */
export function FormSaveBar({
  dirty,
  saving,
  autosavedAt,
  progress,
  secondaryLabel,
  onSecondary,
  primaryLabel,
  onPrimary,
  disabled,
}: FormSaveBarProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!autosavedAt) return;
    const t = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(t);
  }, [autosavedAt]);

  let status: React.ReactNode;
  if (saving) {
    status = (
      <>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Menyimpan ke server…
      </>
    );
  } else if (dirty && autosavedAt) {
    status = (
      <>
        <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
        <span>
          Draf tersimpan di perangkat ini · {relative(autosavedAt, Math.max(now, autosavedAt))}
          <span className="hidden sm:inline text-slate-400"> · belum dikirim ke server</span>
        </span>
      </>
    );
  } else if (dirty) {
    status = (
      <>
        <CloudOff className="h-4 w-4 text-amber-600" aria-hidden /> Ada perubahan yang belum disimpan
      </>
    );
  } else {
    status = <span className="text-slate-400">Tidak ada perubahan</span>;
  }

  return (
    <div className="no-print app-bottom-offset fixed right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="app-container mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600 dark:text-slate-300" aria-live="polite">
          {status}
          <span className="ml-auto whitespace-nowrap text-slate-400 sm:hidden">
            {progress.done}/{progress.total}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="mr-2 hidden whitespace-nowrap text-sm text-slate-500 sm:inline dark:text-slate-400">
            {progress.done}/{progress.total} bagian lengkap
          </span>
          <Button variant="secondary" onClick={onSecondary} disabled={saving || disabled} className="flex-1 sm:flex-none">
            {secondaryLabel}
          </Button>
          <Button onClick={onPrimary} disabled={saving || disabled} className="flex-1 sm:flex-none">
            {primaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
