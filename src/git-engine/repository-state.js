import git from 'isomorphic-git';
import { getFs, pathExists, REPO_DIR, REPO_NAME } from './filesystem.js';
import { getCurrentBranch, listBranches } from './branch.js';
import { getAllCommits } from './history.js';

const ctx = () => ({ fs: getFs(), dir: REPO_DIR });

async function resolveOrNull(ref) {
  try {
    return await git.resolveRef({ ...ctx(), ref });
  } catch {
    return null;
  }
}

/**
 * Returns a normalized, serializable snapshot of the repository, read directly
 * from isomorphic-git. Contains no layout/coordinate information.
 */
export async function getRepositoryState() {
  const initialized = await pathExists(`${REPO_DIR}/.git`);
  if (!initialized) {
    return {
      repository: { initialized: false, name: REPO_NAME },
      head: { type: 'branch', name: null, commit: null },
      branches: [],
      commits: [],
    };
  }

  const currentBranch = await getCurrentBranch();
  const headCommit = await resolveOrNull('HEAD');
  const branchNames = (await listBranches()).sort();

  const branches = [];
  for (const name of branchNames) {
    branches.push({
      name,
      commit: await resolveOrNull(`refs/heads/${name}`),
      current: name === currentBranch,
    });
  }

  return {
    repository: { initialized: true, name: REPO_NAME },
    head: {
      type: currentBranch ? 'branch' : 'detached',
      name: currentBranch,
      commit: headCommit,
    },
    branches,
    commits: await getAllCommits(),
  };
}
