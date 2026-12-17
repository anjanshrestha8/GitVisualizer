import { useEffect } from 'react';
import { useRepositoryStore } from '../store/repository-store.js';

/** Boots the repository once and exposes its state and actions to components. */
export function useGitRepository() {
  const status = useRepositoryStore((s) => s.status);
  const error = useRepositoryStore((s) => s.error);
  const repoState = useRepositoryStore((s) => s.repoState);
  const resetCount = useRepositoryStore((s) => s.resetCount);
  const init = useRepositoryStore((s) => s.init);
  const reset = useRepositoryStore((s) => s.reset);
  const runCommand = useRepositoryStore((s) => s.runCommand);

  useEffect(() => {
    init();
  }, [init]);

  return { status, error, repoState, resetCount, reset, runCommand };
}
