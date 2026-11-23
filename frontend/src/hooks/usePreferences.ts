import { useSyncExternalStore } from 'react';

/** Defaults applied to new problems. Saved in this browser (localStorage). */
export interface Preferences {
  timeLimitMs: number;
  memoryLimitMb: number;
  bruteForceMaxN: number;
  stressIterations: number;
}

export const DEFAULT_PREFERENCES: Preferences = {
  timeLimitMs: 2000,
  memoryLimitMb: 256,
  bruteForceMaxN: 15,
  stressIterations: 100,
};

/** Bounds match what the backend accepts for a problem. */
export const PREFERENCE_LIMITS: Record<keyof Preferences, [number, number]> = {
  timeLimitMs: [100, 60000],
  memoryLimitMb: [16, 4096],
  bruteForceMaxN: [2, 2000],
  stressIterations: [1, 2000],
};

const KEY = 'polypilot-preferences';
const listeners = new Set<() => void>();

export function sanitizePreferences(raw: unknown): Preferences {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_PREFERENCES };
  for (const k of Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[]) {
    const v = Number(src[k]);
    const [lo, hi] = PREFERENCE_LIMITS[k];
    if (Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, Math.round(v)));
  }
  return out;
}

function load(): Preferences {
  try {
    const s = localStorage.getItem(KEY);
    return s ? sanitizePreferences(JSON.parse(s)) : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

let current: Preferences = load();

/** Saves preferences; returns false if the browser refused to store them. */
export function savePreferences(p: Preferences): boolean {
  current = sanitizePreferences(p);
  listeners.forEach((l) => l());
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

export function getPreferences(): Preferences {
  return current;
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => current,
  );
}
