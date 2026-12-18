import { useCallback, useEffect, useRef, useState } from 'react';
import { getRepositoryState, initRepository, resetRepository } from '../git-engine/index.js';
import { dispatchCommand } from '../terminal/command-dispatcher.js';

let initPromise = null;
// Serializes git operations so overlapping commands never interleave.
let queue = Promise.resolve();

function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

function promptBranch(repoState) {
  const head = repoState?.head;
  if (!head) return '…';
  return head.type === 'detached' ? `detached@${head.commit?.slice(0, 7)}` : head.name;
}

/** Initializes the persisted repository once. Later callers share the same promise. */
function startRepository() {
  if (!initPromise) {
    initPromise = enqueue(async () => {
      await initRepository();
      return getRepositoryState();
    });
  }
  return initPromise;
}

/** Owns the playground snapshot in component state and exposes the actions that change it. */
export function useGitRepository() {
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [repoState, setRepoState] = useState(null);
  const [resetCount, setResetCount] = useState(0);
  // Updated before the command promise resolves, so the terminal prompt can read
  // the new branch without waiting for the next render.
  const repoRef = useRef(null);

  const publish = useCallback((next) => {
    repoRef.current = next;
    setRepoState(next);
  }, []);

  const getBranch = useCallback(() => promptBranch(repoRef.current), []);

  useEffect(() => {
    let cancelled = false;
    startRepository().then(
      (next) => {
        if (cancelled) return;
        publish(next);
        setStatus('ready');
        setError(null);
      },
      (err) => {
        if (cancelled) return;
        setStatus('error');
        setError(err?.message ?? String(err));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [publish]);

  const runCommand = useCallback(
    (line) =>
      enqueue(async () => {
        const result = await dispatchCommand(line);
        if (result.changed) publish(await getRepositoryState());
        return result;
      }),
    [publish],
  );

  const reset = useCallback(
    () =>
      enqueue(async () => {
        setStatus('loading');
        try {
          await resetRepository();
          publish(await getRepositoryState());
          setStatus('ready');
          setError(null);
          setResetCount((count) => count + 1);
        } catch (err) {
          setStatus('error');
          setError(err?.message ?? String(err));
        }
      }),
    [publish],
  );

  return { status, error, repoState, resetCount, reset, runCommand, getBranch };
}
