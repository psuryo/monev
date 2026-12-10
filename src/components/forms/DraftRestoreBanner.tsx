'use client';

import React from 'react';
import { History } from 'lucide-react';
import { Button } from '@/components/ui';

export function DraftRestoreBanner({ savedAt, onRestore, onDiscard }: { savedAt: number; onRestore: () => void; onDiscard: () => void }) {
  const when = new Date(savedAt).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return (
    <div role="status" className="no-print mb-4 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 sm:flex-row sm:items-center dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
      <History className="hidden h-5 w-5 shrink-0 sm:block" aria-hidden />
      <p className="flex-1">
        Ada draf formulir ini yang belum dikirim, tersimpan di perangkat ini pada <strong>{when}</strong>. Pulihkan untuk melanjutkan pengisian.
        <span className="block text-blue-800/80 dark:text-blue-300/80">Tanda tangan tidak ikut tersimpan dan perlu dibuat ulang.</span>
      </p>
      <div className="flex shrink-0 gap-2">
        <Button variant="ghost" size="sm" onClick={onDiscard}>Buang</Button>
        <Button size="sm" onClick={onRestore}>Pulihkan draf</Button>
      </div>
    </div>
  );
}
