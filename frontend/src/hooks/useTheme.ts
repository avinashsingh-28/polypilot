import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'polypilot-theme';
const listeners = new Set<() => void>();

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage unavailable */ }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

let current: Theme = initial();
if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', current);

export function setTheme(t: Theme) {
  current = t;
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

/** App-wide light/dark theme, shared by every component that reads it. */
export function useTheme(): readonly [Theme, (t: Theme) => void] {
  const theme = useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => current,
  );
  return [theme, setTheme] as const;
}
