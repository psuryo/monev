'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

const PREFIX = 'simonev.formDraft.';
const AUTOSAVE_DELAY_MS = 1200;

interface StoredDraft<T> {
  savedAt: number;
  data: Partial<T>;
}

function omitKeys<T extends object>(data: T, keys: readonly (keyof T)[]): Partial<T> {
  const copy: Partial<T> = { ...data };
  for (const k of keys) delete copy[k];
  return copy;
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener('simonev-draft', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener('simonev-draft', onChange);
  };
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage full or unavailable: autosave silently becomes a no-op.
  }
  window.dispatchEvent(new Event('simonev-draft'));
}

export interface FormDraftOptions<T extends object> {
  /** Unique per form, e.g. `monev:new` or `monev:<id>`. */
  storageKey: string;
  data: T;
  /** Fields never written to the browser, e.g. signature images. */
  omit?: readonly (keyof T)[];
  /** Server's last-modified time: a browser draft older than this is not offered. */
  serverUpdatedAt?: string | null;
}

/**
 * Tracks unsaved changes and keeps an autosaved copy in localStorage.
 *
 * "Dirty" starts at the user's first interaction (wire `markInteraction` to
 * onChangeCapture/onClickCapture of the form), so values the editor fills in by
 * itself while loading never count as changes.
 */
export function useFormDraft<T extends object>({ storageKey, data, omit = [], serverUpdatedAt }: FormDraftOptions<T>) {
  const key = PREFIX + storageKey;
  // Keyed by value so callers can pass a fresh array literal each render.
  const omitKey = omit.map(String).join('|');
  const serialize = useCallback(
    (d: T) => JSON.stringify(omitKeys(d, (omitKey ? omitKey.split('|') : []) as (keyof T)[])),
    [omitKey],
  );

  const current = serialize(data);
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  const [baseline, setBaseline] = useState<string | null>(null);
  const [mountedAt] = useState(() => Date.now());
  const [decision, setDecision] = useState<'restored' | 'discarded' | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const stored = useMemo<StoredDraft<T> | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredDraft<T>;
    } catch {
      return null;
    }
  }, [raw]);

  const serverTime = serverUpdatedAt ? Date.parse(serverUpdatedAt) : NaN;
  // A draft left from an earlier visit, newer than the server copy and different from it.
  const restorable =
    decision === null &&
    stored !== null &&
    stored.savedAt < mountedAt &&
    !(serverTime > stored.savedAt) &&
    JSON.stringify(stored.data) !== current
      ? stored
      : null;

  const dirty = baseline !== null && current !== baseline;

  const markInteraction = useCallback(() => {
    setBaseline(prev => prev ?? currentRef.current);
  }, []);

  // Autosave, paused while an older draft is still waiting for a restore/discard choice.
  useEffect(() => {
    if (!dirty || restorable) return;
    const t = window.setTimeout(() => {
      const now = Date.now();
      writeStorage(key, JSON.stringify({ savedAt: now, data: JSON.parse(current) }));
      setSavedAt(now);
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [dirty, restorable, current, key]);

  /** Returns the stored fields; the caller merges them into its state. */
  const restore = useCallback((): Partial<T> | null => {
    if (!restorable) return null;
    setBaseline(prev => prev ?? currentRef.current);
    setDecision('restored');
    return restorable.data;
  }, [restorable]);

  const discard = useCallback(() => {
    writeStorage(key, null);
    setDecision('discarded');
  }, [key]);

  /** Call after a successful server save: drops the browser copy and resets "dirty". */
  const markSaved = useCallback((savedData?: T) => {
    writeStorage(key, null);
    setSavedAt(null);
    setBaseline(savedData ? serialize(savedData) : null);
  }, [key, serialize]);

  return {
    dirty,
    markInteraction,
    autosavedAt: savedAt,
    restorable: restorable ? { savedAt: restorable.savedAt } : null,
    restore,
    discard,
    markSaved,
  };
}
