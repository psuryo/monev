'use client';

import React, { useEffect, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface FormSection {
  id: string;
  label: string;
  /** complete ✓, incomplete (required, still missing), optional (nice to have), na (not used for this form). */
  state: 'complete' | 'incomplete' | 'optional' | 'na';
}

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // Move focus for keyboard and screen-reader users without a second scroll.
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

function StateIcon({ state, index }: { state: FormSection['state']; index: number }) {
  if (state === 'complete') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
        <Check className="h-3.5 w-3.5" aria-hidden />
      </span>
    );
  }
  if (state === 'na') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold',
        state === 'incomplete'
          ? 'border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300'
          : 'border-dashed border-slate-300 text-slate-400 dark:border-slate-600',
      )}
    >
      {index + 1}
    </span>
  );
}

const STATE_TEXT: Record<FormSection['state'], string> = {
  complete: 'lengkap',
  incomplete: 'belum lengkap',
  optional: 'opsional',
  na: 'tidak berlaku',
};

/** Section list with completion state: sticky sidebar on large screens, chip row on small ones. */
export function FormSectionNav({ sections, className }: { sections: FormSection[]; className?: string }) {
  const [activeId, setActiveId] = useState<string | null>(sections[0]?.id ?? null);
  const ids = sections.map(s => s.id).join('|');

  useEffect(() => {
    const els = ids.split('|').map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px' },
    );
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  const done = sections.filter(s => s.state === 'complete').length;
  const counted = sections.filter(s => s.state !== 'na').length;

  return (
    <>
      {/* Small screens: horizontal chips */}
      <nav aria-label="Bagian formulir" className={cn('no-print -mx-4 overflow-x-auto px-4 pb-1 lg:hidden', className)}>
        <ol className="flex gap-2">
          {sections.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => scrollToSection(s.id)}
                className={cn(
                  'flex items-center gap-2 rounded-full border bg-white py-1 pl-1 pr-3 text-sm font-medium dark:bg-slate-950',
                  activeId === s.id ? 'border-blue-300 text-blue-700 dark:border-blue-800 dark:text-blue-300' : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300',
                )}
              >
                <StateIcon state={s.state} index={i} />
                {s.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Large screens: sticky sidebar */}
      <nav aria-label="Bagian formulir" className={cn('no-print sticky top-36 hidden self-start lg:block', className)}>
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {done} dari {counted} bagian lengkap
        </p>
        <ol className="space-y-1">
          {sections.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => scrollToSection(s.id)}
                aria-current={activeId === s.id ? 'step' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                  activeId === s.id
                    ? 'bg-white font-semibold text-slate-900 shadow-xs ring-1 ring-slate-200 dark:bg-slate-950 dark:text-white dark:ring-slate-800'
                    : 'text-slate-600 hover:bg-white/70 dark:text-slate-400 dark:hover:bg-slate-900',
                  s.state === 'na' && 'opacity-60',
                )}
              >
                <StateIcon state={s.state} index={i} />
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug">{s.label}</span>
                  <span className="sr-only">, {STATE_TEXT[s.state]}</span>
                  {s.state === 'optional' && <span className="block text-xs font-normal text-slate-400">Opsional</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

export { scrollToSection };
