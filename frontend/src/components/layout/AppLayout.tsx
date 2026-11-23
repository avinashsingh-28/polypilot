import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { FolderKanban, KeyRound, LogOut, Moon, Sparkles, Sun } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '../../auth/AuthContext';
import { WorkerPill } from '../common/SystemStatus';

/** The three top-level tabs, plus the problem workspace (which lives under "My problems"). */
export type NavView = 'create' | 'problems' | 'settings' | 'workspace';

interface AppLayoutProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  children: React.ReactNode;
  problemCount?: number;
}

const TABS: { id: Exclude<NavView, 'workspace'>; label: string; short: string; icon: typeof Sparkles }[] = [
  { id: 'create', label: 'Create problem', short: 'Create', icon: Sparkles },
  { id: 'problems', label: 'My problems', short: 'Problems', icon: FolderKanban },
  { id: 'settings', label: 'Settings & API keys', short: 'Settings', icon: KeyRound },
];

export const AppLayout: React.FC<AppLayoutProps> = ({ currentView, onNavigate, children, problemCount = 0 }) => {
  const [theme, setTheme] = useTheme();
  const active = currentView === 'workspace' ? 'problems' : currentView;

  return (
    <div className="pp-shell">
      <div className="pp-aurora" aria-hidden="true" />

      <header className="pp-topbar">
        <div className="pp-topbar-inner">
          <button className="pp-brand" onClick={() => onNavigate('create')} aria-label="PolyPilot home">
            <Logo size={34} />
          </button>

          <nav className="pp-tabs" aria-label="Main">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className="pp-tab"
                data-active={active === id}
                aria-current={active === id ? 'page' : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon size={16} />
                <span>{label}</span>
                {id === 'problems' && problemCount > 0 && <span className="pp-tab-count">{problemCount}</span>}
              </button>
            ))}
          </nav>

          <div className="pp-topbar-actions">
            <WorkerPill />
            <button
              className="pp-icon-btn"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <UserMenu onSettings={() => onNavigate('settings')} />
          </div>
        </div>
      </header>

      <main className="pp-main">
        <div className="pp-page fade-up" key={currentView}>
          {children}
        </div>
      </main>

      {/* Phones: the tabs move to a bottom bar */}
      <nav className="pp-bottombar" aria-label="Main">
        {TABS.map(({ id, short, icon: Icon }) => (
          <button key={id} className="pp-bottom-tab" data-active={active === id} onClick={() => onNavigate(id)}
            aria-current={active === id ? 'page' : undefined}>
            <Icon size={20} />
            <span>{short}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

const UserMenu: React.FC<{ onSettings: () => void }> = ({ onSettings }) => {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!user) return null;
  const initial = user.email.charAt(0).toUpperCase();

  return (
    <div className="pp-user" ref={ref}>
      <button className="pp-avatar" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}
        aria-label="Account menu" title={user.email}>
        {initial}
      </button>
      {open && (
        <div className="pp-menu fade-up" role="menu">
          <div className="pp-menu-head">
            <span className="pp-avatar pp-avatar-lg" aria-hidden="true">{initial}</span>
            <div style={{ minWidth: 0 }}>
              <div className="pp-menu-label">Signed in as</div>
              <div className="pp-menu-email" title={user.email}>{user.email}</div>
            </div>
          </div>
          <button role="menuitem" className="pp-menu-item" onClick={() => { setOpen(false); onSettings(); }}>
            <KeyRound size={15} /> Settings & API keys
          </button>
          <button role="menuitem" className="pp-menu-item pp-menu-danger" onClick={() => void logout()}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
};
