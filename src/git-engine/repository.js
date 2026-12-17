import git from 'isomorphic-git';
import { getFs, pathExists, removeRecursive, REPO_DIR } from './filesystem.js';

export const DEFAULT_BRANCH = 'main';
export const DEFAULT_AUTHOR = { name: 'Developer', email: 'developer@example.com' };

/**
 * Makes sure a repository exists with the default branch and an initial commit.
 * Safe to call repeatedly; returns true when something had to be created.
 */
export async function initRepository() {
  const fs = getFs();
  const dir = REPO_DIR;
  let created = false;

  if (!(await pathExists(dir))) {
    await fs.promises.mkdir(dir);
  }

  if (!(await pathExists(`${dir}/.git`))) {
    await git.init({ fs, dir, defaultBranch: DEFAULT_BRANCH });
    created = true;
  }

  const hasCommit = await git
    .resolveRef({ fs, dir, ref: 'HEAD' })
    .then(() => true)
    .catch(() => false);

  if (!hasCommit) {
    await fs.promises.writeFile(
      `${dir}/README.md`,
      '# git-playground\n\nA sandbox repository for the Git Visualizer.\n',
    );
    await git.add({ fs, dir, filepath: 'README.md' });
    await git.commit({
      fs,
      dir,
      message: 'Initial commit',
      author: DEFAULT_AUTHOR,
      committer: DEFAULT_AUTHOR,
    });
    created = true;
  }

  return created;
}

/** Deletes the playground repository and creates a fresh one. */
export async function resetRepository() {
  await removeRecursive(REPO_DIR);
  await initRepository();
}
