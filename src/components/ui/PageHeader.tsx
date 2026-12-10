import React from 'react';
import { cn } from '@/lib/cn';

/** Standard page title block: optional eyebrow, title, description and right-aligned actions. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-b border-slate-200/80 pb-4 md:flex-row md:items-end md:justify-between dark:border-slate-800',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">{eyebrow}</div>}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{title}</h1>
        {description && (
          <p className="mt-1 max-w-3xl text-sm text-slate-500 sm:text-base dark:text-slate-400">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
