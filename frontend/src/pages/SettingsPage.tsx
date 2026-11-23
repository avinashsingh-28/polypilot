import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Cpu, RotateCcw, Terminal, Zap } from 'lucide-react';
import {
  DEFAULT_PREFERENCES, PREFERENCE_LIMITS, Preferences, savePreferences, sanitizePreferences, usePreferences,
} from '../hooks/usePreferences';

const FIELDS: { key: keyof Preferences; label: string; hint: string; icon: React.ReactNode; step: number }[] = [
  { key: 'timeLimitMs', label: 'Time limit (ms)', hint: 'Per test, for new problems', icon: <Clock size={12} />, step: 250 },
  { key: 'memoryLimitMb', label: 'Memory limit (MB)', hint: 'For new problems', icon: <Cpu size={12} />, step: 64 },
  { key: 'bruteForceMaxN', label: 'Brute-force max n', hint: 'Largest n the AI brute force and "small" tests must handle', icon: <Zap size={12} />, step: 1 },
  { key: 'stressIterations', label: 'Stress / differential iterations', hint: 'Default iterations when you run comparisons', icon: <Zap size={12} />, step: 10 },
];

export const SettingsPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const saved = usePreferences();
  const [draft, setDraft] = useState<Record<keyof Preferences, string>>(() => toDraft(saved));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const parsed = sanitizePreferences(Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v === '' ? NaN : Number(v)])));
  const dirty = (Object.keys(parsed) as (keyof Preferences)[]).some((k) => parsed[k] !== saved[k] || String(parsed[k]) !== draft[k]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = savePreferences(parsed);
    setDraft(toDraft(parsed));
    setNotice(ok
      ? { ok: true, text: 'Saved. New problems will start with these defaults.' }
      : { ok: false, text: 'Applied for this session, but your browser blocked saving them permanently.' });
  };

  const reset = () => { setDraft(toDraft(DEFAULT_PREFERENCES)); setNotice(null); };

  return (
    <div style={{ maxWidth: embedded ? undefined : '840px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {!embedded && (
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>Preferences</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Defaults for new problems.</p>
        </div>
      )}

      {notice && (
        <div role="status" className={`pp-alert ${notice.ok ? 'pp-alert-ok' : 'pp-alert-error'}`}>
          {notice.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}<span>{notice.text}</span>
        </div>
      )}

      <form onSubmit={save} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 650 }}>New problem defaults</h3>
          <p className="form-hint" style={{ marginTop: 4 }}>Saved in this browser. You can still change any value on the Create problem form.</p>
        </div>

        <div className="form-grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {FIELDS.map(({ key, label, hint, icon, step }) => {
            const [lo, hi] = PREFERENCE_LIMITS[key];
            return (
              <div className="form-group" key={key}>
                <label className="form-label" htmlFor={`pref-${key}`}>{icon} {label}</label>
                <input id={`pref-${key}`} type="number" className="form-input" min={lo} max={hi} step={step} required
                  value={draft[key]} onChange={(e) => { setDraft({ ...draft, [key]: e.target.value }); setNotice(null); }} />
                <span className="form-hint">{hint} ({lo}–{hi})</span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset to defaults</button>
          <button type="submit" className="btn btn-primary" disabled={!dirty}>Save preferences</button>
        </div>
      </form>

      <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ fontSize: 16, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 8 }}><Terminal size={16} /> Sandbox compiler</h3>
        <p className="form-hint">Fixed on the server for every solution, validator, checker and generator. It isn't configurable.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          <code style={{ padding: '10px 12px' }}>C++17 · g++ -std=c++17 -O2</code>
          <code style={{ padding: '10px 12px' }}>Python 3</code>
        </div>
      </div>
    </div>
  );
};

function toDraft(p: Preferences): Record<keyof Preferences, string> {
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) as Record<keyof Preferences, string>;
}
