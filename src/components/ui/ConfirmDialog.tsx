'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { Button } from './Button';

export interface ConfirmOptions {
  title: string;
  description?: React.ReactNode;
  /** Name the action on the button, e.g. "Hapus formulir" rather than "OK". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red styling for destructive actions. Focus starts on Cancel. */
  destructive?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    // A second request while one is open resolves the first as cancelled.
    resolver.current?.(false);
    previousFocus.current = document.activeElement as HTMLElement | null;
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
    previousFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!options) return;
    (options.destructive ? cancelRef : confirmRef).current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      } else if (e.key === 'Tab') {
        // Keep focus inside the dialog's two buttons.
        const items = [cancelRef.current, confirmRef.current].filter(Boolean) as HTMLElement[];
        const idx = items.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        const next = e.shiftKey ? (idx <= 0 ? items.length - 1 : idx - 1) : (idx + 1) % items.length;
        items[next]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [options, close]);

  const Icon = options?.destructive ? AlertTriangle : HelpCircle;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div className="no-print fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center">
          <div className="ui-fade-in absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => close(false)} aria-hidden />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ui-confirm-title"
            aria-describedby={options.description ? 'ui-confirm-desc' : undefined}
            className="ui-dialog-in relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex gap-4">
              <div
                className={
                  options.destructive
                    ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                    : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400'
                }
              >
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="ui-confirm-title" className="text-base font-semibold text-slate-900 dark:text-white">
                  {options.title}
                </h2>
                {options.description && (
                  <div id="ui-confirm-desc" className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    {options.description}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button ref={cancelRef} variant="secondary" onClick={() => close(false)}>
                {options.cancelLabel ?? 'Batal'}
              </Button>
              <Button
                ref={confirmRef}
                variant={options.destructive ? 'danger' : 'primary'}
                onClick={() => close(true)}
              >
                {options.confirmLabel ?? 'Lanjutkan'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

/** Returns an async replacement for window.confirm(): `if (!(await confirm({...}))) return;` */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside <UiProvider>');
  return ctx;
}
