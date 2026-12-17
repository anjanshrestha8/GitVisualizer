import { create } from 'zustand';
import { getRepositoryState, initRepository, resetRepository } from '../git-engine/index.js';
import { dispatchCommand } from '../terminal/command-dispatcher.js';

let initPromise = null;
// Serializes git operations so overlapping commands never interleave.
let queue = Promise.resolve();
const enqueue = (task) => {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
};

export const useRepositoryStore = create((set, get) => ({
  status: 'loading', // 'loading' | 'ready' | 'error'
  error: null,
  repoState: null,
  resetCount: 0,

  /** Initializes (or reopens) the persisted repository. Idempotent. */
  init() {
    if (!initPromise) {
      initPromise = enqueue(async () => {
        try {
          await initRepository();
          set({ repoState: await getRepositoryState(), status: 'ready', error: null });
        } catch (error) {
          set({ status: 'error', error: error?.message ?? String(error) });
        }
      });
    }
    return initPromise;
  },

  /** Re-reads the repository state from isomorphic-git. */
  refresh() {
    return enqueue(async () => {
      set({ repoState: await getRepositoryState() });
    });
  },

  /** Runs a terminal line, then refreshes state if the repo may have changed. */
  runCommand(line) {
    return enqueue(async () => {
      const result = await dispatchCommand(line);
      if (result.changed) set({ repoState: await getRepositoryState() });
      return result;
    });
  },

  /** Wipes the playground repository and creates a fresh one. */
  reset() {
    return enqueue(async () => {
      set({ status: 'loading' });
      try {
        await resetRepository();
        set({
          repoState: await getRepositoryState(),
          status: 'ready',
          error: null,
          resetCount: get().resetCount + 1,
        });
      } catch (error) {
        set({ status: 'error', error: error?.message ?? String(error) });
      }
    });
  },
}));
