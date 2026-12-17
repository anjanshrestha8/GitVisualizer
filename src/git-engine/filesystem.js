import LightningFS from '@isomorphic-git/lightning-fs';

export const FS_NAME = 'git-visualizer-fs';
export const REPO_NAME = 'git-playground';
export const REPO_DIR = `/${REPO_NAME}`;

let fs = null;

/** Lazily creates the IndexedDB-backed filesystem (persists across refreshes). */
export function getFs() {
  if (!fs) fs = new LightningFS(FS_NAME);
  return fs;
}

export async function pathExists(path) {
  try {
    await getFs().promises.stat(path);
    return true;
  } catch {
    return false;
  }
}

/** Recursively removes a file or directory. */
export async function removeRecursive(path) {
  const { promises } = getFs();
  let stat;
  try {
    stat = await promises.lstat(path);
  } catch {
    return;
  }
  if (stat.isDirectory()) {
    const entries = await promises.readdir(path);
    for (const entry of entries) {
      await removeRecursive(`${path}/${entry}`);
    }
    await promises.rmdir(path);
  } else {
    await promises.unlink(path);
  }
}
