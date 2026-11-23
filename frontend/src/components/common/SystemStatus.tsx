import React, { useEffect, useState } from 'react';
import { Bot, Cpu, Globe2, Server } from 'lucide-react';
import { apiClient } from '../../api/client';
import { polygonApi, PolygonStatus } from '../../api/polygon';

const HEALTH_BASE = (import.meta.env.VITE_API_URL ?? '/api/v1').replace(/\/api\/v1$/, '');

export type Level = 'ok' | 'warn' | 'error' | 'loading';

interface WorkerState { ok: boolean; sandbox: boolean; busy: number; queued: number }
interface AiState { configured: boolean; model: string; label?: string; source?: string | null; calls_last_24h: number; daily_limit: number }

async function fetchWorker(): Promise<WorkerState> {
  try {
    const r = await fetch(`${HEALTH_BASE}/health/worker`, { credentials: 'include' });
    const d = await r.json();
    return { ok: r.ok && d.workers_alive > 0, sandbox: !!d.sandbox_available, busy: d.workers_busy ?? 0, queued: d.queued_runs ?? 0 };
  } catch {
    return { ok: false, sandbox: false, busy: 0, queued: 0 };
  }
}

/** Live verification-worker status, polled every 30s. */
export function useWorker() {
  const [worker, setWorker] = useState<WorkerState | null>(null);
  useEffect(() => {
    let stop = false;
    const tick = () => fetchWorker().then((w) => { if (!stop) setWorker(w); });
    void tick();
    const t = setInterval(tick, 30000);
    return () => { stop = true; clearInterval(t); };
  }, []);
  return worker;
}

/** Live system status from the backend (nothing here is simulated). */
export function useSystemStatus() {
  const worker = useWorker();
  const [ai, setAi] = useState<AiState | null>(null);
  const [polygon, setPolygon] = useState<PolygonStatus | null>(null);
  const [db, setDb] = useState<boolean | null>(null);
  useEffect(() => {
    fetch(`${HEALTH_BASE}/health/ready`).then((r) => setDb(r.ok)).catch(() => setDb(false));
    apiClient<AiState>('/ai/status').then(setAi).catch(() => setAi(null));
    polygonApi.status().then(setPolygon).catch(() => setPolygon(null));
  }, []);
  return { worker, ai, polygon, db };
}

function workerLevel(w: WorkerState | null): [Level, string] {
  if (!w) return ['loading', 'Checking worker…'];
  if (!w.ok) return ['error', 'Worker offline'];
  if (!w.sandbox) return ['warn', 'Sandbox unavailable'];
  if (w.busy) return ['warn', `Busy · ${w.queued} queued`];
  return ['ok', 'Worker online'];
}

/** Compact status pill for the top bar. */
export const WorkerPill: React.FC = () => {
  const [level, label] = workerLevel(useWorker());
  return (
    <span className="pp-pill hide-narrow" data-level={level} role="status" title={label}>
      <span className="pp-dot" data-level={level} />
      <span>{label}</span>
    </span>
  );
};

/** Full system-status list (server, worker, AI, Polygon). */
export const SystemStatusPanel: React.FC = () => {
  const { worker, ai, polygon, db } = useSystemStatus();
  const checks: { label: string; detail: string; level: Level; icon: React.ReactNode }[] = [
    { label: 'Server & database', icon: <Server size={17} />,
      level: db === null ? 'loading' : db ? 'ok' : 'error', detail: db === null ? 'Checking…' : db ? 'Connected' : 'Database unreachable' },
    { label: 'Verification worker', icon: <Cpu size={17} />,
      level: !worker ? 'loading' : !worker.ok ? 'error' : !worker.sandbox ? 'warn' : 'ok',
      detail: !worker ? 'Checking…' : !worker.ok ? 'Offline — start python -m app.worker' : !worker.sandbox ? 'Online, but the Docker sandbox is unavailable'
        : worker.busy ? `Running a job · ${worker.queued} queued` : 'Online · sandbox ready' },
    { label: 'AI provider', icon: <Bot size={17} />,
      level: !ai ? 'loading' : ai.configured ? 'ok' : 'warn',
      detail: !ai ? 'Checking…' : !ai.configured ? 'No API key yet — add one under API keys'
        : ai.source === 'own' ? `${ai.label ?? ''} · ${ai.model} · your key · ${ai.calls_last_24h} calls today`
        : `${ai.model} · ${ai.calls_last_24h}/${ai.daily_limit} calls today` },
    { label: 'Codeforces Polygon', icon: <Globe2 size={17} />,
      level: !polygon ? 'loading' : !polygon.configured ? 'warn' : polygon.last_test_ok === false ? 'error' : polygon.last_success_at ? 'ok' : 'warn',
      detail: !polygon ? 'Checking…' : !polygon.configured ? 'Not connected — add keys under Polygon'
        : polygon.last_test_ok === false ? `Last connection test failed (${polygon.last_test_kind})`
        : polygon.last_success_at ? `Connected · ${polygon.accessible_problems ?? '?'} problems accessible` : 'Credentials saved · run a connection test' },
  ];
  return (
    <div className="pp-status-grid">
      {checks.map((c) => (
        <div key={c.label} className="pp-status-item card">
          <div className="pp-status-icon" data-level={c.level}>{c.icon}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="pp-status-label">{c.label}</div>
            <div className="pp-status-detail" title={c.detail}>{c.detail}</div>
          </div>
          <span className="pp-dot" data-level={c.level} aria-label={c.level} />
        </div>
      ))}
    </div>
  );
};
