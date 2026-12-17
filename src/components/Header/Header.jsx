export default function Header({ status, error, repoState, onReset }) {
  const initialized = repoState?.repository.initialized;
  const head = repoState?.head;
  const branchLabel = head ? (head.type === 'detached' ? `detached @ ${head.commit?.slice(0, 7)}` : head.name) : '—';

  let statusText = 'Initializing…';
  let statusClass = 'badge--pending';
  if (status === 'error') {
    statusText = 'Error';
    statusClass = 'badge--error';
  } else if (status === 'ready' && initialized) {
    statusText = 'Initialized';
    statusClass = 'badge--ok';
  }

  return (
    <header className="header">
      <div className="header__left">
        <h1 className="header__title">Git Visualizer</h1>
        <span className="header__repo">
          repo: <strong>{repoState?.repository.name ?? 'git-playground'}</strong>
        </span>
        <span className={`badge ${statusClass}`} title={error ?? undefined}>
          {statusText}
        </span>
      </div>
      <div className="header__right">
        <span className="header__branch">
          branch: <strong>{branchLabel}</strong>
        </span>
        <button type="button" className="btn btn--danger" onClick={onReset} disabled={status === 'loading'}>
          Reset repository
        </button>
      </div>
    </header>
  );
}
