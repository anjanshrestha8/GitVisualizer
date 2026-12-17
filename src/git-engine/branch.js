import git from 'isomorphic-git';
import { GitError } from './errors.js';
import { getFs, REPO_DIR } from './filesystem.js';

const ctx = () => ({ fs: getFs(), dir: REPO_DIR });

/**
 * Validates a branch name using a subset of `git check-ref-format` rules.
 * Returns an error reason, or null when the name is valid.
 */
export function getBranchNameProblem(name) {
  if (typeof name !== 'string' || name.length === 0) return 'name is empty';
  if (name === '@' || name === 'HEAD') return `'${name}' is a reserved name`;
  if (name.startsWith('-')) return 'name cannot start with "-"';
  if (name.startsWith('/') || name.endsWith('/')) return 'name cannot start or end with "/"';
  if (name.includes('//')) return 'name cannot contain "//"';
  if (name.endsWith('.')) return 'name cannot end with "."';
  if (name.includes('..')) return 'name cannot contain ".."';
  if (name.includes('@{')) return 'name cannot contain "@{"';
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x20\x7f~^:?*[\\]/.test(name)) {
    return 'name contains forbidden characters (space, ~ ^ : ? * [ \\)';
  }
  for (const part of name.split('/')) {
    if (part.startsWith('.')) return 'path components cannot start with "."';
    if (part.endsWith('.lock')) return 'path components cannot end with ".lock"';
  }
  return null;
}

function assertValidBranchName(name) {
  const problem = getBranchNameProblem(name);
  if (problem) {
    throw new GitError(`fatal: '${name}' is not a valid branch name (${problem})`);
  }
}

export async function listBranches() {
  return git.listBranches(ctx());
}

/** Current branch name, or null if HEAD is detached. */
export async function getCurrentBranch() {
  const name = await git.currentBranch({ ...ctx(), fullname: false });
  return name || null;
}

export async function branchExists(name) {
  const branches = await listBranches();
  return branches.includes(name);
}

/** `git checkout -b <name>`: create a branch at HEAD and switch to it. */
export async function createAndCheckoutBranch(name) {
  assertValidBranchName(name);
  if (await branchExists(name)) {
    throw new GitError(`fatal: a branch named '${name}' already exists`);
  }
  // The new branch points at the current commit, so the working tree is
  // untouched and any local changes are carried over, exactly like real Git.
  await git.branch({ ...ctx(), ref: name, checkout: true });
  return { message: `Switched to a new branch '${name}'` };
}

/** Files that are modified, staged, deleted, or untracked in the working tree. */
async function getDirtyFiles() {
  const matrix = await git.statusMatrix(ctx());
  return matrix
    .filter(([, head, workdir, stage]) => {
      const clean = (head === 1 && workdir === 1 && stage === 1) || (head === 0 && workdir === 0 && stage === 0);
      return !clean;
    })
    .map(([filepath]) => filepath);
}

/** Files whose content differs between two branches. */
async function getFilesDifferingBetween(refA, refB) {
  const paths = await git.walk({
    ...ctx(),
    trees: [git.TREE({ ref: refA }), git.TREE({ ref: refB })],
    map: async (filepath, [a, b]) => {
      if (filepath === '.') return undefined;
      const [typeA, typeB] = await Promise.all([a?.type(), b?.type()]);
      if (typeA === 'tree' || typeB === 'tree') return undefined; // keep descending
      const [oidA, oidB] = await Promise.all([a?.oid(), b?.oid()]);
      return oidA === oidB ? undefined : filepath;
    },
  });
  return paths.filter(Boolean);
}

function conflictError(filepaths) {
  const list = filepaths.map((f) => `\t${f}`).join('\n');
  return new GitError(
    'error: Your local changes to the following files would be overwritten by checkout:\n' +
      `${list}\n` +
      'Please commit your changes or stash them before you switch branches.\n' +
      'Aborting',
  );
}

/** `git switch <name>`: switch to an existing branch without losing local changes. */
export async function switchBranch(name) {
  assertValidBranchName(name);

  if (!(await branchExists(name))) {
    throw new GitError(`fatal: invalid reference: ${name}`);
  }

  const current = await getCurrentBranch();
  if (current === name) {
    return { message: `Already on '${name}'`, changed: false };
  }

  // Refuse to overwrite local changes (isomorphic-git's own check is the backstop).
  if (current) {
    const dirty = new Set(await getDirtyFiles());
    if (dirty.size > 0) {
      const differing = await getFilesDifferingBetween(current, name);
      const conflicts = differing.filter((f) => dirty.has(f));
      if (conflicts.length > 0) throw conflictError(conflicts);
    }
  }

  try {
    await git.checkout({ ...ctx(), ref: name });
  } catch (err) {
    if (err?.code === 'CheckoutConflictError') {
      throw conflictError(err.data?.filepaths ?? []);
    }
    throw err;
  }
  return { message: `Switched to branch '${name}'`, changed: true };
}
