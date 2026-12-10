'use client';

import React from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export interface ChecklistIssue {
  sectionId: string;
  message: string;
}

/**
 * Shown above the A4 preview in the review step. Blocking issues disable submit;
 * warnings are worth a look but don't stop it.
 */
export function ReviewChecklist({
  blocking,
  warnings,
  onBack,
  onFix,
  onSubmit,
  submitting,
  submitLabel,
  extraActions,
}: {
  blocking: ChecklistIssue[];
  warnings: ChecklistIssue[];
  onBack: () => void;
  onFix: (sectionId: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  submitLabel: string;
  extraActions?: React.ReactNode;
}) {
  const ready = blocking.length === 0;
  return (
    <Card className="no-print mb-4 w-full max-w-4xl p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Periksa sebelum mengirim</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Ini tampilan formulir seperti saat dicetak. Pastikan isinya benar.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali mengedit
          </Button>
          {extraActions}
          <Button onClick={onSubmit} loading={submitting} disabled={!ready}>
            {!submitting && <Send className="h-4 w-4" aria-hidden />}
            {submitLabel}
          </Button>
        </div>
      </div>

      {ready && warnings.length === 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> Semua bagian wajib sudah lengkap.
        </p>
      )}

      {(blocking.length > 0 || warnings.length > 0) && (
        <ul className="mt-4 space-y-2">
          {blocking.map(i => (
            <li key={`b-${i.sectionId}-${i.message}`} className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{i.message}</span>
              <button type="button" onClick={() => onFix(i.sectionId)} className="shrink-0 font-semibold underline underline-offset-2 cursor-pointer">
                Perbaiki
              </button>
            </li>
          ))}
          {warnings.map(i => (
            <li key={`w-${i.sectionId}-${i.message}`} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{i.message}</span>
              <button type="button" onClick={() => onFix(i.sectionId)} className="shrink-0 font-semibold underline underline-offset-2 cursor-pointer">
                Lihat
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
