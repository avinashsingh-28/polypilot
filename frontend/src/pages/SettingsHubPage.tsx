import React, { lazy, Suspense, useState } from 'react';
import { Activity, Globe2, KeyRound, LogOut, Moon, Palette, SlidersHorizontal, Sun } from 'lucide-react';
import { SystemStatusPanel } from '../components/common/SystemStatus';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../hooks/useTheme';

const AIProvidersPage = lazy(() => import('./AIProvidersPage').then((m) => ({ default: m.AIProvidersPage })));
const PolygonSettingsPage = lazy(() => import('./PolygonSettingsPage').then((m) => ({ default: m.PolygonSettingsPage })));
const SettingsPage = lazy(() => import('./SettingsPage').then((m) => ({ default: m.SettingsPage })));

type Section = 'ai' | 'polygon' | 'preferences' | 'appearance' | 'status';

const SECTIONS: { id: Section; label: string; desc: string; icon: typeof KeyRound }[] = [
  { id: 'ai', label: 'AI API keys', desc: 'Bring your own key for any provider. Keys are encrypted on the server and never shown again — only the last 4 characters.', icon: KeyRound },
  { id: 'polygon', label: 'Codeforces Polygon', desc: 'Official Polygon API key and secret. Requests are signed on the backend; the secret never reaches the browser.', icon: Globe2 },
  { id: 'preferences', label: 'Preferences', desc: 'Defaults for new problems, and the compiler the sandbox uses.', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance & account', desc: 'Theme and session.', icon: Palette },
  { id: 'status', label: 'System status', desc: 'Live health of the server, verification worker, AI provider and Polygon connection.', icon: Activity },
];

export const SettingsHubPage: React.FC = () => {
  const [section, setSection] = useState<Section>('ai');
  const current = SECTIONS.find((s) => s.id === section)!;

  return (
    <div className="settings">
      <section className="settings-head">
        <span className="eyebrow"><KeyRound size={13} /> Settings</span>
        <h1>Settings & API keys</h1>
        <p>Connect your AI provider and Polygon account, and tune your defaults.</p>
      </section>

      <div className="settings-layout">
        <nav className="settings-nav card" aria-label="Settings sections">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} className="settings-nav-item" data-active={section === id}
              aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
              <span className="settings-nav-icon"><Icon size={16} /></span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content fade-up" key={section}>
          <header className="settings-section-head">
            <h2>{current.label}</h2>
            <p>{current.desc}</p>
          </header>
          <Suspense fallback={<div role="status" className="muted">Loading…</div>}>
            {section === 'ai' && <AIProvidersPage embedded />}
            {section === 'polygon' && <PolygonSettingsPage embedded />}
            {section === 'preferences' && <SettingsPage embedded />}
            {section === 'appearance' && <Appearance />}
            {section === 'status' && <SystemStatusPanel />}
          </Suspense>
        </div>
      </div>
    </div>
  );
};

const Appearance: React.FC = () => {
  const [theme, setTheme] = useTheme();
  const { user, logout } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ padding: 22 }}>
        <div className="form-label" style={{ marginBottom: 12 }}>Theme</div>
        <div className="theme-grid">
          {(['light', 'dark'] as const).map((t) => (
            <button key={t} className="theme-card" data-active={theme === t} data-preview={t} onClick={() => setTheme(t)}
              aria-pressed={theme === t}>
              <span className="theme-preview" aria-hidden="true">
                <span className="tp-bar" /><span className="tp-line" /><span className="tp-line short" />
              </span>
              <span className="theme-name">{t === 'light' ? <Sun size={14} /> : <Moon size={14} />} {t === 'light' ? 'Light' : 'Dark'}</span>
            </button>
          ))}
        </div>
      </div>
      {user && (
        <div className="card" style={{ padding: 22, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className="pp-avatar pp-avatar-lg" aria-hidden="true">{user.email.charAt(0).toUpperCase()}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="form-label">Signed in as</div>
            <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{user.email}</div>
          </div>
          <button className="btn btn-danger" onClick={() => void logout()}><LogOut size={14} /> Sign out</button>
        </div>
      )}
    </div>
  );
};
