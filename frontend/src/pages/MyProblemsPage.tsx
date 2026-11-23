import React, { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Cpu, FolderKanban, Globe2, History, Loader2, Plus, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Problem } from '../types/problem';
import { Badge } from '../components/common/Badge';
import { Mascot } from '../components/common/Logo';
import { useWorker } from '../components/common/SystemStatus';
import { useAuth } from '../auth/AuthContext';

const VerificationHistoryPage = lazy(() => import('./VerificationHistoryPage').then((m) => ({ default: m.VerificationHistoryPage })));

interface MyProblemsPageProps {
  problems: Problem[];
  onOpenProblem: (id: string) => void;
  onNavigateNewProblem: () => void;
}

const STATUS_FILTERS: { id: string; label: string; match: (p: Problem) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'draft', label: 'Drafts', match: (p) => p.status === 'draft' },
  { id: 'progress', label: 'In progress', match: (p) => p.status === 'generating' || p.status === 'verifying' },
  { id: 'ready', label: 'Generated', match: (p) => p.status === 'generated' },
  { id: 'done', label: 'Verified', match: (p) => p.status === 'verified' || p.status === 'published' },
  { id: 'failed', label: 'Failed', match: (p) => p.status === 'failed' },
];

const DIFF_TONE: Record<string, string> = {
  '800-1100': 'var(--success-text)',
  '1100-1400': 'var(--info-text)',
  '1400-1600': 'var(--brand-primary)',
  '1700-2000': 'var(--warning-text)',
};
const toneFor = (d: string) => Object.entries(DIFF_TONE).find(([k]) => d.includes(k))?.[1] ?? 'var(--danger-text)';

function timeAgo(iso?: string): string {
  if (!iso) return '—';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export const MyProblemsPage: React.FC<MyProblemsPageProps> = ({ problems, onOpenProblem, onNavigateNewProblem }) => {
  const { user } = useAuth();
  const worker = useWorker();
  const [view, setView] = useState<'problems' | 'history'>('problems');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');

  const sorted = useMemo(
    () => [...problems].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')),
    [problems],
  );
  const q = query.trim().toLowerCase();
  const filter = STATUS_FILTERS.find((f) => f.id === status) ?? STATUS_FILTERS[0];
  const visible = sorted.filter((p) => filter.match(p) && (!q ||
    [p.title, p.shortIdea, p.slug, p.intendedAlgorithm].some((v) => v?.toLowerCase().includes(q))));

  const generated = problems.filter((p) => ['generated', 'verified', 'published'].includes(p.status)).length;
  const running = problems.filter((p) => p.status === 'generating' || p.status === 'verifying').length;
  const name = user?.email.split('@')[0];

  return (
    <div className="problems">
      <section className="problems-head">
        <div>
          <span className="eyebrow"><FolderKanban size={13} /> Workspace</span>
          <h1>{name ? `Welcome back, ${name}` : 'My problems'}</h1>
          <p>Every problem you've drafted — open one to verify it and publish to Polygon.</p>
        </div>
        <button className="btn btn-primary btn-lg" onClick={onNavigateNewProblem}><Plus size={17} /> New problem</button>
      </section>

      <div className="stat-row">
        <Stat icon={<FolderKanban size={18} />} label="Problems" value={problems.length} tone="var(--brand-primary)" />
        <Stat icon={<Sparkles size={18} />} label="AI-generated" value={generated} tone="var(--brand-accent)" />
        <Stat icon={running ? <Loader2 size={18} className="spin" /> : <Cpu size={18} />} label="In progress" value={running} tone="var(--info-text)" />
        <Stat icon={<ShieldCheck size={18} />} label="Verification queue" tone="var(--success-text)"
          value={worker ? worker.queued + worker.busy : '—'}
          hint={!worker ? 'Checking…' : worker.ok ? (worker.busy ? 'Worker busy' : 'Worker idle') : 'Worker offline'} />
      </div>

      <div className="toolbar">
        <div className="seg seg-lg" role="tablist" aria-label="View">
          <button role="tab" aria-selected={view === 'problems'} className="seg-item" data-active={view === 'problems'} onClick={() => setView('problems')}>
            <FolderKanban size={15} /> Problems
          </button>
          <button role="tab" aria-selected={view === 'history'} className="seg-item" data-active={view === 'history'} onClick={() => setView('history')}>
            <History size={15} /> Verification history
          </button>
        </div>
        {view === 'problems' && (
          <div className="search">
            <Search size={15} />
            <input type="search" placeholder="Search title, idea, algorithm…" value={query}
              onChange={(e) => setQuery(e.target.value)} aria-label="Search problems" />
          </div>
        )}
      </div>

      {view === 'history' ? (
        <Suspense fallback={<div role="status" className="muted">Loading…</div>}>
          <VerificationHistoryPage problems={problems} onOpenProblem={onOpenProblem} embedded />
        </Suspense>
      ) : (
        <>
          <div className="chips" role="radiogroup" aria-label="Filter by status">
            {STATUS_FILTERS.map((f) => {
              const n = problems.filter(f.match).length;
              return (
                <button key={f.id} role="radio" aria-checked={status === f.id} className="chip" data-active={status === f.id}
                  onClick={() => setStatus(f.id)}>
                  {f.label}<span className="chip-n">{n}</span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="card empty">
              <Mascot size={112} className="pp-float" />
              <h3>{problems.length === 0 ? 'No problems yet' : 'Nothing matches'}</h3>
              <p>{problems.length === 0
                ? 'Describe an idea in a sentence — PolyPilot drafts the statement, solutions, validator and generator for you to verify.'
                : 'Try a different search or status filter.'}</p>
              {problems.length === 0 && (
                <button className="btn btn-primary btn-lg" onClick={onNavigateNewProblem}><Sparkles size={16} /> Create your first problem</button>
              )}
            </div>
          ) : (
            <div className="problem-grid">
              {visible.map((p) => (
                <button key={p.id} className="problem-card card" onClick={() => onOpenProblem(p.id)}
                  style={{ '--tone': toneFor(p.difficulty) } as React.CSSProperties}>
                  <div className="problem-card-top">
                    <Badge status={p.status} size="sm" />
                    <span className="problem-open" aria-hidden="true"><ArrowUpRight size={16} /></span>
                  </div>
                  <h3>{p.title}</h3>
                  <p className="problem-idea">{p.shortIdea || 'No description yet.'}</p>
                  <div className="problem-tags">
                    <span className="diff-tag">{p.difficulty.replace(/\s*\(.*\)/, '')}</span>
                    {p.intendedAlgorithm && <span className="tag">{p.intendedAlgorithm}</span>}
                    {p.polygon?.linked && <span className="tag tag-info"><Globe2 size={11} /> Polygon #{p.polygon.problemId}</span>}
                  </div>
                  <div className="problem-foot">
                    <span className="mono">{p.slug}</span>
                    <span><Clock size={12} /> {timeAgo(p.updatedAt)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; tone: string; hint?: string }> = ({ icon, label, value, tone, hint }) => (
  <div className="stat card" style={{ '--tone': tone } as React.CSSProperties}>
    <div className="stat-icon">{icon}</div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  </div>
);
