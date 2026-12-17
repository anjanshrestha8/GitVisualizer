import git from 'isomorphic-git';
import { getFs, REPO_DIR } from './filesystem.js';
import { listBranches } from './branch.js';

const ctx = () => ({ fs: getFs(), dir: REPO_DIR });

function normalizeCommit({ oid, commit }) {
  return {
    hash: oid,
    shortHash: oid.slice(0, 7),
    message: commit.message.trim(),
    parents: commit.parent ?? [],
    author: { name: commit.author.name, email: commit.author.email },
    timestamp: commit.author.timestamp,
  };
}

/**
 * Collects every commit reachable from any local branch (and HEAD, in case it
 * is detached), de-duplicated and sorted newest first.
 */
export async function getAllCommits() {
  const refs = [...(await listBranches()), 'HEAD'];
  const byHash = new Map();

  for (const ref of refs) {
    let entries;
    try {
      entries = await git.log({ ...ctx(), ref });
    } catch {
      continue; // e.g. HEAD pointing at an unborn branch
    }
    for (const entry of entries) {
      if (!byHash.has(entry.oid)) byHash.set(entry.oid, normalizeCommit(entry));
    }
  }

  return [...byHash.values()].sort((a, b) => b.timestamp - a.timestamp);
}
