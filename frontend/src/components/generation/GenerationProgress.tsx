import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Bot, Braces, CheckCircle2, ChevronDown, Circle, Code2, FileText, FlaskConical, Loader2,
  ShieldCheck, Shuffle, Timer, Turtle, XCircle,
} from 'lucide-react';
import type { GenerationStatus, GenerationStepLog } from '../../hooks/useGeneration';
import { problemsApi, type ApiArtifact } from '../../api/client';
import './generation.css';

interface GenerationProgressProps {
  status: GenerationStatus | null;
  isGenerating: boolean;
  error: string | null;
  onDismiss?: () => void;
}

type StepState = 'pending' | 'running' | 'completed' | 'failed';

const ALL_STEPS: { key: string; name: string; desc: string; icon: typeof Braces; kind: 'spec' | 'text' | 'code' }[] = [
  { key: 'specification', name: 'Specification', desc: 'Formalising the idea: constraints, samples, edge cases and the intended complexity.', icon: Braces, kind: 'spec' },
  { key: 'statement', name: 'Problem statement', desc: 'Writing the Codeforces-style statement with input, output and examples.', icon: FileText, kind: 'text' },
  { key: 'reference_solution', name: 'Reference solution', desc: 'Writing the intended, accepted C++ solution.', icon: Code2, kind: 'code' },
  { key: 'brute_force', name: 'Brute-force solution', desc: 'Writing a slow but obviously correct solution to cross-check the reference.', icon: Turtle, kind: 'code' },
  { key: 'validator', name: 'Validator', desc: 'Writing the testlib validator that checks every input against the constraints.', icon: ShieldCheck, kind: 'code' },
  { key: 'generator', name: 'Test generator', desc: 'Writing the testlib generator for small, large and edge-case tests.', icon: Shuffle, kind: 'code' },
  { key: 'editorial', name: 'Editorial', desc: 'Explaining the solution idea, proof and complexity.', icon: BookOpen, kind: 'text' },
];

function stepState(key: string, idx: number, status: GenerationStatus | null): StepState {
  if (!status) return idx === 0 ? 'running' : 'pending';
  const log = status.stepsLog.find((s) => s.key === key);
  if (log) return log.status as StepState;
  if (idx + 1 < status.currentStep) return 'completed';
  if (idx + 1 === status.currentStep && status.status === 'running') return 'running';
  return 'pending';
}

function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

/** Re-renders every second while `active`, for live timers. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export const GenerationProgress: React.FC<GenerationProgressProps> = ({ status, isGenerating, error, onDismiss }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [artifacts, setArtifacts] = useState<Record<string, ApiArtifact>>({});
  const [openKey, setOpenKey] = useState<string | null | undefined>(undefined); // undefined = follow latest
  const now = useNow(isGenerating);

  const isDone = status?.status === 'completed';
  const isFailed = status?.status === 'failed' || !!error;
  const states = ALL_STEPS.map((s, i) => stepState(s.key, i, status));
  const doneCount = states.filter((s) => s === 'completed').length;
  const latestDone = ALL_STEPS.filter((_, i) => states[i] === 'completed').pop()?.key ?? null;
  const shownKey = openKey === undefined ? latestDone : openKey;
  const model = status?.stepsLog.find((s) => s.model)?.model;

  // Bring the panel into view when a run starts (the button is far down the form).
  useEffect(() => {
    if (isGenerating) rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isGenerating]);

  // Fetch each step's output as soon as it is saved.
  const problemId = status?.problemId;
  useEffect(() => {
    if (!problemId || doneCount === 0) return;
    let cancelled = false;
    problemsApi.listArtifacts(problemId)
      .then((list) => { if (!cancelled) setArtifacts(Object.fromEntries(list.map((a) => [a.artifact_type, a]))); })
      .catch(() => { /* previews are best-effort; the workspace has the full artifacts */ });
    return () => { cancelled = true; };
  }, [problemId, doneCount]);

  if (!isGenerating && !status && !error) return null;

  const totalMs = status?.startedAt
    ? (status.completedAt ? new Date(status.completedAt).getTime() : now) - new Date(status.startedAt).getTime()
    : 0;
  const pct = isDone ? 100 : Math.round((doneCount / ALL_STEPS.length) * 100);
  const runningIdx = states.indexOf('running');

  return (
    <section ref={rootRef} className="gen card" data-state={isDone ? 'done' : isFailed ? 'failed' : 'running'} aria-live="polite">
      <header className="gen-head">
        <div className="gen-head-icon">
          {isDone ? <CheckCircle2 size={20} /> : isFailed ? <XCircle size={20} /> : <Loader2 size={20} className="spin" />}
        </div>
        <div className="gen-head-text">
          <h3>
            {isDone ? 'Problem generated' : isFailed ? 'Generation stopped'
              : runningIdx >= 0 ? `Step ${runningIdx + 1} of ${ALL_STEPS.length} · ${ALL_STEPS[runningIdx].name}` : 'Starting…'}
          </h3>
          <div className="gen-meta">
            <span><CheckCircle2 size={12} /> {doneCount}/{ALL_STEPS.length} steps</span>
            {totalMs > 0 && <span><Timer size={12} /> {fmtDuration(totalMs)}</span>}
            {model && <span title="AI provider and model"><Bot size={12} /> {model}</span>}
          </div>
        </div>
        {(isDone || isFailed) && onDismiss && (
          <button className="btn btn-ghost gen-dismiss" onClick={onDismiss}>Dismiss</button>
        )}
      </header>

      <div className="gen-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>

      {(error || status?.errorMessage) && <div role="alert" className="pp-alert pp-alert-error gen-error">{status?.errorMessage || error}</div>}

      <ol className="gen-steps">
        {ALL_STEPS.map((step, idx) => {
          const state = states[idx];
          const log: GenerationStepLog | undefined = status?.stepsLog.find((s) => s.key === step.key);
          const art = artifacts[step.key];
          const canOpen = state === 'completed' && !!art;
          const open = canOpen && shownKey === step.key;
          const elapsed = state === 'running' && log?.startedAt ? now - new Date(log.startedAt).getTime() : null;
          const Icon = step.icon;
          return (
            <li key={step.key} className="gen-step" data-state={state} data-open={open}>
              <div className="gen-rail" aria-hidden="true">
                <span className="gen-node">
                  {state === 'completed' ? <CheckCircle2 size={16} /> : state === 'failed' ? <XCircle size={16} />
                    : state === 'running' ? <Loader2 size={16} className="spin" /> : <Circle size={14} />}
                </span>
              </div>
              <div className="gen-step-body">
                <button type="button" className="gen-step-head" disabled={!canOpen} aria-expanded={open}
                  onClick={() => setOpenKey(open ? null : step.key)}>
                  <span className="gen-step-icon"><Icon size={15} /></span>
                  <span className="gen-step-title">
                    <strong>{step.name}</strong>
                    <span>{state === 'failed' && log?.error ? log.error : step.desc}</span>
                  </span>
                  <span className="gen-step-time">
                    {state === 'running' && <>{elapsed != null ? fmtDuration(elapsed) : ''}<em>working</em></>}
                    {state === 'completed' && log?.durationMs != null && fmtDuration(log.durationMs)}
                    {state === 'pending' && <em>waiting</em>}
                  </span>
                  {canOpen && <ChevronDown size={16} className="gen-chev" />}
                </button>
                {state === 'running' && <div className="gen-shimmer" aria-hidden="true"><span /><span /><span /></div>}
                {open && art && <Preview kind={step.kind} content={art.content} />}
              </div>
            </li>
          );
        })}
      </ol>

      {isDone && (
        <footer className="gen-foot">
          <FlaskConical size={14} /> All {ALL_STEPS.length} artifacts are saved. Open the workspace to review them and run verification.
        </footer>
      )}
    </section>
  );
};

const Preview: React.FC<{ kind: 'spec' | 'text' | 'code'; content: string }> = ({ kind, content }) => {
  const spec = useMemo(() => {
    if (kind !== 'spec') return null;
    try { return JSON.parse(content) as Record<string, unknown>; } catch { return null; }
  }, [kind, content]);

  if (spec) {
    const c = (spec.constraints ?? {}) as { n_max?: unknown; other?: unknown };
    const cx = (spec.complexity ?? {}) as { time?: unknown; space?: unknown };
    const samples = Array.isArray(spec.samples) ? spec.samples as { input?: string; output?: string }[] : [];
    const edges = Array.isArray(spec.edge_cases) ? (spec.edge_cases as unknown[]).map(String) : [];
    const rows: [string, React.ReactNode][] = [
      ['Name', String(spec.problem_name ?? '—')],
      ['Algorithm', String(spec.intended_algorithm ?? '—')],
      ['Complexity', [cx.time, cx.space].filter(Boolean).map(String).join(' · ') || '—'],
      ['Constraints', [c.n_max != null ? `n ≤ ${c.n_max}` : null, ...(Array.isArray(c.other) ? c.other.map(String) : [])].filter(Boolean).join('; ') || '—'],
    ];
    return (
      <div className="gen-preview gen-spec">
        <p className="gen-spec-statement">{String(spec.formal_statement ?? '')}</p>
        <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {samples[0] && (
          <div className="gen-sample">
            <div><span>Sample input</span><pre>{samples[0].input}</pre></div>
            <div><span>Sample output</span><pre>{samples[0].output}</pre></div>
          </div>
        )}
        {edges.length > 0 && (
          <div className="gen-edges"><span>Edge cases</span><ul>{edges.slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul></div>
        )}
      </div>
    );
  }
  return <pre className={`gen-preview ${kind === 'code' ? 'gen-code' : 'gen-text'}`}>{content}</pre>;
};
