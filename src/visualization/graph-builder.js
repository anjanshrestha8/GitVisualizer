import { getBranchColor, DETACHED_COLOR } from '../utils/colors.js';

const FALLBACK_COLOR = '#8b949e';

/** Hashes reachable from `tip` (inclusive) following parent links. */
function collectAncestors(tip, commitsByHash) {
  const seen = new Set();
  const stack = [tip];
  while (stack.length) {
    const hash = stack.pop();
    if (!hash || seen.has(hash) || !commitsByHash.has(hash)) continue;
    seen.add(hash);
    stack.push(...commitsByHash.get(hash).parents);
  }
  return seen;
}

/**
 * Converts a repository state (see getRepositoryState) into React Flow nodes
 * and edges. Positions are NOT computed here; see graph-layout.js.
 */
export function buildGraph(state) {
  const { commits, branches, head } = state;
  const commitsByHash = new Map(commits.map((c) => [c.hash, c]));

  // Which branch "owns" (colors) each commit: prefer main, then alphabetical.
  const ordered = [...branches].sort((a, b) => {
    if (a.name === 'main') return -1;
    if (b.name === 'main') return 1;
    return a.name.localeCompare(b.name);
  });
  const owner = new Map();
  for (const branch of ordered) {
    for (const hash of collectAncestors(branch.commit, commitsByHash)) {
      if (!owner.has(hash)) owner.set(hash, branch.name);
    }
  }

  const labelsByCommit = new Map();
  for (const branch of branches) {
    if (!labelsByCommit.has(branch.commit)) labelsByCommit.set(branch.commit, []);
    labelsByCommit.get(branch.commit).push({
      name: branch.name,
      color: getBranchColor(branch.name),
      current: branch.current,
    });
  }

  const colorFor = (hash) => {
    const name = owner.get(hash);
    return name ? getBranchColor(name) : FALLBACK_COLOR;
  };

  const nodes = commits.map((commit) => {
    const isHead = commit.hash === head.commit;
    return {
      id: commit.hash,
      type: 'commit',
      position: { x: 0, y: 0 },
      data: {
        hash: commit.hash,
        shortHash: commit.shortHash,
        message: commit.message,
        author: commit.author.name,
        timestamp: commit.timestamp,
        branches: (labelsByCommit.get(commit.hash) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
        isHead,
        detached: isHead && head.type === 'detached',
        color: isHead && head.type === 'detached' ? DETACHED_COLOR : colorFor(commit.hash),
      },
    };
  });

  const edges = [];
  for (const commit of commits) {
    for (const parent of commit.parents) {
      if (!commitsByHash.has(parent)) continue;
      edges.push({
        id: `${parent}->${commit.hash}`,
        source: parent,
        target: commit.hash,
        type: 'smoothstep',
        animated: false,
        markerEnd: { type: 'arrowclosed', color: colorFor(commit.hash) },
        style: { stroke: colorFor(commit.hash), strokeWidth: 2 },
      });
    }
  }

  return { nodes, edges };
}
