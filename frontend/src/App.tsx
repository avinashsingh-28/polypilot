import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AppLayout, NavView } from './components/layout/AppLayout';
import { MyProblemsPage } from './pages/MyProblemsPage';
const NewProblemPage = lazy(() => import('./pages/NewProblemPage').then((m) => ({ default: m.NewProblemPage })));
const ProblemWorkspacePage = lazy(() => import('./pages/ProblemWorkspacePage').then((m) => ({ default: m.ProblemWorkspacePage })));
const SettingsHubPage = lazy(() => import('./pages/SettingsHubPage').then((m) => ({ default: m.SettingsHubPage })));
import { Problem } from './types/problem';
import { useProblems } from './hooks/useProblems';
import { Mascot } from './components/common/Logo';

export const App: React.FC = () => {
  // null until the user navigates: land on "My problems" when there are some, otherwise on "Create".
  const [chosenView, setCurrentView] = useState<NavView | null>(null);
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);

  const { problems, loading, error, createProblem, refreshProblems, loadProblemArtifacts } = useProblems();
  const currentView: NavView = chosenView ?? (problems.length > 0 ? 'problems' : 'create');

  const activeProblem = problems.find(p => p.id === activeProblemId) || problems[0] || null;

  useEffect(() => {
    if (activeProblem?.id) {
      loadProblemArtifacts(activeProblem.id);
    }
  }, [activeProblem?.id, loadProblemArtifacts]);

  const handleOpenProblem = (id: string) => {
    setActiveProblemId(id);
    loadProblemArtifacts(id);
    setCurrentView('workspace');
  };

  const handleCreateDraft = async (newProblem: Problem): Promise<Problem> => {
    // No offline fallback: a draft that was not saved by the backend must not appear as saved.
    const created = await createProblem(newProblem);
    setActiveProblemId(created.id);
    return created;
  };

  const renderCurrentView = () => {
    if (loading && problems.length === 0) {
      return (
        <div className="boot">
          <Mascot size={96} className="pp-float" />
          <div className="boot-bar"><span /></div>
          <span>Connecting to PolyPilot…</span>
          {error && (
            <p className="boot-error">
              {error}{' '}
              <button className="auth-link" onClick={refreshProblems}>Retry</button>
            </p>
          )}
        </div>
      );
    }

    const problemsPage = (
      <MyProblemsPage
        problems={problems}
        onOpenProblem={handleOpenProblem}
        onNavigateNewProblem={() => setCurrentView('create')}
      />
    );

    switch (currentView) {
      case 'create':
        return (
          <NewProblemPage
            onCreateDraft={handleCreateDraft}
            onNavigateProblems={() => setCurrentView('problems')}
            onNavigateWorkspace={(id) => handleOpenProblem(id)}
          />
        );
      case 'workspace':
        return activeProblem ? (
          <ProblemWorkspacePage
            problem={activeProblem}
            onBack={() => setCurrentView('problems')}
            onRefreshProblem={loadProblemArtifacts}
          />
        ) : problemsPage;
      case 'settings':
        return <SettingsHubPage />;
      case 'problems':
      default:
        return problemsPage;
    }
  };

  return (
    <AppLayout
      currentView={currentView}
      onNavigate={setCurrentView}
      problemCount={problems.length}
    >
      <Suspense fallback={<div role="status" className="muted" style={{ padding: 24 }}>Loading…</div>}>
        {renderCurrentView()}
      </Suspense>
    </AppLayout>
  );
};

export default App;
