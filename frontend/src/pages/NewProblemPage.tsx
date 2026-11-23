import React, { useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Cpu,
  FileText,
  Gauge,
  SlidersHorizontal,
  TestTubes,
  Wand2,
} from 'lucide-react';
import { Mascot } from '../components/common/Logo';
import { getPreferences } from '../hooks/usePreferences';
import { Problem, ProblemDifficulty } from '../types/problem';
import { useGeneration } from '../hooks/useGeneration';
import { GenerationProgress } from '../components/generation/GenerationProgress';

const DIFFICULTIES: { value: ProblemDifficulty; label: string; range: string }[] = [
  { value: 'Div. 2 A (800-1100)', label: 'Div 2 A', range: '800–1100' },
  { value: 'Div. 2 B (1100-1400)', label: 'Div 2 B', range: '1100–1400' },
  { value: 'Div. 2 C (1400-1600)', label: 'Div 2 C', range: '1400–1600' },
  { value: 'Div. 2 D / Div. 1 B (1700-2000)', label: 'Div 2 D', range: '1700–2000' },
  { value: 'Div. 1 C+ (2100+)', label: 'Div 1 C+', range: '2100+' },
];

const LANGUAGES = ['C++17', 'C++20', 'Python 3', 'Java 17'];

const DELIVERABLES = [
  'Formal statement & samples',
  'Reference solution',
  'Brute-force solution',
  'testlib validator',
  'Test generator',
  'Editorial',
];

interface NewProblemPageProps {
  onCreateDraft: (problem: Problem) => Promise<Problem | void> | void;
  onNavigateProblems: () => void;
  onNavigateWorkspace?: (id: string) => void;
}

export const NewProblemPage: React.FC<NewProblemPageProps> = ({
  onCreateDraft,
  onNavigateProblems,
  onNavigateWorkspace,
}) => {
  const [prefs] = useState(getPreferences);
  const [title, setTitle] = useState('');
  const [shortIdea, setShortIdea] = useState('');
  const [intendedAlgorithm, setIntendedAlgorithm] = useState('');
  const [constraints, setConstraints] = useState('');
  const [inputDescription, setInputDescription] = useState('');
  const [outputDescription, setOutputDescription] = useState('');
  const [timeLimitMs, setTimeLimitMs] = useState(prefs.timeLimitMs);
  const [memoryLimitMb, setMemoryLimitMb] = useState(prefs.memoryLimitMb);
  const [difficulty, setDifficulty] = useState<ProblemDifficulty>('Div. 2 C (1400-1600)');
  const [preferredLanguage, setPreferredLanguage] = useState('C++17');
  const [sampleInput, setSampleInput] = useState('');
  const [sampleOutput, setSampleOutput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Advanced fields
  const [bruteForceThreshold, setBruteForceThreshold] = useState(prefs.bruteForceMaxN);
  const [stressTestCount, setStressTestCount] = useState(prefs.stressIterations);

  // Validation, submission & Generation state
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedDraft, setSubmittedDraft] = useState<Problem | null>(null);
  const [createdProblemId, setCreatedProblemId] = useState<string | null>(null);

  const {
    isGenerating,
    status: genStatus,
    error: genError,
    startGeneration,
  } = useGeneration();

  const handleGenerateClick = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation: User must provide at least a short idea or title
    if (!shortIdea.trim() && !title.trim()) {
      setFormError('Please enter at least a Problem Title or a Short Problem Idea to proceed.');
      return;
    }

    const generatedSlug = (title || shortIdea.slice(0, 24))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const newProblem: Problem = {
      id: `poly-${Date.now().toString().slice(-4)}`,
      title: title.trim() || 'Untitled Problem Concept',
      slug: generatedSlug || 'untitled-problem',
      shortIdea: shortIdea.trim(),
      difficulty,
      intendedAlgorithm: intendedAlgorithm.trim(),
      constraints: constraints.trim(),
      timeLimitMs,
      memoryLimitMb,
      preferredLanguage,
      inputFormat: inputDescription.trim() || undefined,
      outputFormat: outputDescription.trim() || undefined,
      sampleInput: sampleInput.trim() ? sampleInput : undefined,
      sampleOutput: sampleOutput.trim() ? sampleOutput : undefined,
      bruteForceMaxN: bruteForceThreshold,
      stressIterations: stressTestCount,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      artifacts: undefined,
    };

    setSubmitting(true);
    try {
      const res = await onCreateDraft(newProblem);
      const targetProblem = (res && typeof res === 'object' && 'id' in res) ? (res as Problem) : newProblem;
      setSubmittedDraft(targetProblem);
      setCreatedProblemId(targetProblem.id);
      // Start AI multi-step generation pipeline
      await startGeneration(targetProblem.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save problem';
      setFormError(`Save failed: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const diff = DIFFICULTIES.find((d) => d.value === difficulty);

  return (
    <div className="create">
      {/* Hero */}
      <section className="create-hero">
        <div className="create-hero-text">
          <span className="eyebrow"><Wand2 size={13} /> AI problem studio</span>
          <h1>What are we building today?</h1>
          <p>Describe the idea in a sentence. PolyPilot drafts the statement, solutions, validator, test generator and editorial — ready to verify.</p>
        </div>
        <div className="create-hero-art" aria-hidden="true">
          <div className="create-hero-glow" />
          <Mascot size={132} className="pp-float" />
        </div>
      </section>

      {/* Generation progress */}
      {(isGenerating || genStatus || genError) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <GenerationProgress
            status={genStatus}
            isGenerating={isGenerating}
            error={genError}
            onDismiss={() => setSubmittedDraft(null)}
          />
          {submittedDraft && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {onNavigateWorkspace && (
                <button type="button" className="btn btn-primary"
                  onClick={() => onNavigateWorkspace(createdProblemId || submittedDraft.id)}>
                  Open in workspace <ArrowRight size={14} />
                </button>
              )}
              <button type="button" onClick={onNavigateProblems} className="btn btn-secondary">View all problems</button>
              <button type="button" className="btn btn-ghost"
                onClick={() => { setSubmittedDraft(null); setTitle(''); setShortIdea(''); }}>
                Create another
              </button>
            </div>
          )}
        </div>
      )}

      {formError && (
        <div role="alert" className="pp-alert pp-alert-error"><AlertCircle size={16} /><span>{formError}</span></div>
      )}

      <form onSubmit={handleGenerateClick} className="create-grid">
        <div className="create-main">
          {/* Composer */}
          <div className="composer">
            <input
              type="text"
              className="composer-title"
              placeholder="Untitled problem"
              aria-label="Problem title (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="composer-idea"
              aria-label="Problem idea"
              placeholder="Describe the idea… e.g. Given an array of n integers and a threshold k, count the ways to split it so every segment's XOR is greater than k."
              value={shortIdea}
              onChange={(e) => setShortIdea(e.target.value)}
            />
            <div className="composer-foot">
              <span><Sparkles size={13} /> One sentence is enough — everything else is optional.</span>
              <span className="composer-count">{shortIdea.length} chars</span>
            </div>
          </div>

          {/* Difficulty */}
          <section className="card create-section">
            <h2><Gauge size={16} /> Difficulty</h2>
            <div className="choice-grid" role="radiogroup" aria-label="Estimated difficulty">
              {DIFFICULTIES.map((d) => (
                <button key={d.value} type="button" role="radio" aria-checked={difficulty === d.value}
                  className="choice" data-active={difficulty === d.value} onClick={() => setDifficulty(d.value)}>
                  <strong>{d.label}</strong>
                  <span>{d.range}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Specification */}
          <section className="card create-section">
            <h2><FileText size={16} /> Specification <span className="opt">optional</span></h2>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="np-algo">Intended algorithm</label>
                <input id="np-algo" type="text" className="form-input" placeholder="e.g. Trie + DP, segment tree"
                  value={intendedAlgorithm} onChange={(e) => setIntendedAlgorithm(e.target.value)} />
              </div>
              <div className="form-group">
                <span className="form-label">Solution language</span>
                <div className="seg" role="radiogroup" aria-label="Preferred solution language">
                  {LANGUAGES.map((l) => (
                    <button key={l} type="button" role="radio" aria-checked={preferredLanguage === l}
                      className="seg-item" data-active={preferredLanguage === l} onClick={() => setPreferredLanguage(l)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="np-cons">Constraints</label>
              <input id="np-cons" type="text" className="form-input" placeholder="e.g. 1 ≤ n ≤ 2·10⁵, 0 ≤ aᵢ, k < 2³⁰"
                value={constraints} onChange={(e) => setConstraints(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="np-in">Input format</label>
                <textarea id="np-in" className="form-textarea" style={{ minHeight: 76 }}
                  placeholder="e.g. First line contains t. Each test has n and k, then the array."
                  value={inputDescription} onChange={(e) => setInputDescription(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="np-out">Output format</label>
                <textarea id="np-out" className="form-textarea" style={{ minHeight: 76 }}
                  placeholder="e.g. The answer modulo 998244353 for each test."
                  value={outputDescription} onChange={(e) => setOutputDescription(e.target.value)} />
              </div>
            </div>
          </section>

          {/* Limits & samples */}
          <section className="card create-section">
            <h2><TestTubes size={16} /> Limits & samples</h2>
            <p className="form-hint" style={{ marginTop: -8 }}>A sample you enter is used verbatim as the first example. Leave the output empty to let the AI compute it.</p>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="np-tl"><Clock size={12} /> Time limit (ms)</label>
                <input id="np-tl" type="number" className="form-input" value={timeLimitMs}
                  onChange={(e) => setTimeLimitMs(Number(e.target.value))} min={100} max={60000} step={250} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="np-ml"><Cpu size={12} /> Memory limit (MB)</label>
                <input id="np-ml" type="number" className="form-input" value={memoryLimitMb}
                  onChange={(e) => setMemoryLimitMb(Number(e.target.value))} min={16} max={4096} step={64} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="np-si">Sample input</label>
                <textarea id="np-si" className="form-textarea mono" placeholder={'2\n4 2\n3 1 4 2'}
                  value={sampleInput} onChange={(e) => setSampleInput(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="np-so">Sample output</label>
                <textarea id="np-so" className="form-textarea mono" placeholder={'2\n3'}
                  value={sampleOutput} onChange={(e) => setSampleOutput(e.target.value)} />
              </div>
            </div>
          </section>

          {/* Advanced */}
          <section className="card create-section create-advanced" data-open={showAdvanced}>
            <button type="button" className="create-advanced-toggle" onClick={() => setShowAdvanced(!showAdvanced)}
              aria-expanded={showAdvanced}>
              <h2><SlidersHorizontal size={16} /> Advanced <span className="opt">brute force & stress testing</span></h2>
              <ChevronDown size={18} className="chev" />
            </button>
            {showAdvanced && (
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="np-stress">Stress / differential iterations</label>
                  <input id="np-stress" type="number" className="form-input" value={stressTestCount}
                    onChange={(e) => setStressTestCount(Number(e.target.value))} min={1} max={2000} />
                  <span className="form-hint">Default rounds when you run reference vs. brute force</span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="np-bf">Brute-force max n</label>
                  <input id="np-bf" type="number" className="form-input" value={bruteForceThreshold}
                    onChange={(e) => setBruteForceThreshold(Number(e.target.value))} min={2} max={2000} />
                  <span className="form-hint">The AI brute force and "small" generated tests stay within this n</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="create-aside">
          <div className="card summary">
            <div className="summary-head">
              <span className="eyebrow">Summary</span>
              <h3>{title.trim() || 'Untitled problem'}</h3>
            </div>
            <dl className="summary-meta">
              <div><dt>Difficulty</dt><dd>{diff?.label} · {diff?.range}</dd></div>
              <div><dt>Language</dt><dd>{preferredLanguage}</dd></div>
              <div><dt>Limits</dt><dd>{timeLimitMs} ms · {memoryLimitMb} MB</dd></div>
            </dl>
            <div className="summary-list">
              <span className="summary-list-title">PolyPilot will draft</span>
              <ul>
                {DELIVERABLES.map((d) => (
                  <li key={d}><span className="tick"><Check size={11} strokeWidth={3} /></span>{d}</li>
                ))}
              </ul>
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              <Sparkles size={17} />
              {submitting ? 'Saving…' : 'Generate problem'}
            </button>
            <p className="summary-note">Nothing is published until you verify and approve it.</p>
          </div>
        </aside>
      </form>
    </div>
  );
};
