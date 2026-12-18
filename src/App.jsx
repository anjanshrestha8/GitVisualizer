import Header from './components/Header/Header.jsx';
import CommitGraph from './components/CommitGraph/CommitGraph.jsx';
import Terminal from './components/Terminal/Terminal.jsx';
import { useGitRepository } from './hooks/useGitRepository.js';
import { REPO_NAME } from './git-engine/index.js';

export default function App() {
  const { status, error, repoState, resetCount, reset, runCommand, getBranch } = useGitRepository();

  return (
    <div className="app">
      <Header status={status} error={error} repoState={repoState} onReset={reset} />
      <main className="app__main">
        {status === 'error' ? (
          <div className="graph-panel__placeholder graph-panel__placeholder--error">
            Failed to initialize repository: {error}
          </div>
        ) : (
          <CommitGraph repoState={repoState} loading={status === 'loading'} />
        )}
      </main>
      <Terminal repoName={REPO_NAME} resetCount={resetCount} runCommand={runCommand} getBranch={getBranch} />
    </div>
  );
}
