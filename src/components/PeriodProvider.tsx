'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TahunAkademik } from '@/types/monev';
import { pickDefaultTahunAkademik } from '@/lib/tahun-akademik';

const STORAGE_KEY = 'simonev.tahunAkademikId';

interface PeriodContextValue {
  /** All academic periods, newest first as returned by the API. */
  periods: TahunAkademik[];
  /** The period the whole app is currently showing. Null until loaded or when none exist. */
  period: TahunAkademik | null;
  periodId: string;
  setPeriodId: (id: string) => void;
  /** Re-fetch the period list, e.g. after an admin adds or activates one. */
  reload: () => Promise<void>;
  loading: boolean;
}

const PeriodContext = createContext<PeriodContextValue | null>(null);

function readStored(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

async function fetchPeriods(): Promise<TahunAkademik[] | null> {
  try {
    const json = await fetch('/api/tahun-akademik').then(r => r.json());
    return json.success ? (json.data as TahunAkademik[]) : null;
  } catch {
    return null;
  }
}

/**
 * One academic period for the whole app. Defaults to the active period (else the
 * latest); a user's own choice is remembered in localStorage until that period
 * no longer exists.
 */
export function PeriodProvider({ children }: { children: React.ReactNode }) {
  const [periods, setPeriods] = useState<TahunAkademik[]>([]);
  const [periodId, setPeriodIdState] = useState('');
  const [loading, setLoading] = useState(true);

  const apply = useCallback((list: TahunAkademik[] | null) => {
    if (list) {
      setPeriods(list);
      setPeriodIdState(prev => {
        const wanted = prev || readStored();
        if (wanted && list.some(t => t.id === wanted)) return wanted;
        return pickDefaultTahunAkademik(list)?.id || '';
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchPeriods().then(list => {
      if (!cancelled) apply(list);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const reload = useCallback(async () => {
    apply(await fetchPeriods());
  }, [apply]);

  const setPeriodId = useCallback((id: string) => {
    setPeriodIdState(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Private mode etc.: the choice just won't survive a reload.
    }
  }, []);

  const value = useMemo<PeriodContextValue>(
    () => ({
      periods,
      period: periods.find(t => t.id === periodId) || null,
      periodId,
      setPeriodId,
      reload,
      loading,
    }),
    [periods, periodId, setPeriodId, reload, loading],
  );

  return <PeriodContext.Provider value={value}>{children}</PeriodContext.Provider>;
}

export function usePeriod(): PeriodContextValue {
  const ctx = useContext(PeriodContext);
  if (!ctx) throw new Error('usePeriod must be used inside <PeriodProvider>');
  return ctx;
}

export function formatPeriod(ta: Pick<TahunAkademik, 'tahun_ajaran' | 'semester'>): string {
  return `${ta.tahun_ajaran} ${ta.semester === 'GENAP' ? 'Genap' : 'Gasal'}`;
}
