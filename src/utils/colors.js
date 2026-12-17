const MAIN_COLOR = '#58a6ff';

function hashString(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Stable color per branch name (same name -> same color across refreshes). */
export function getBranchColor(name) {
  if (name === 'main' || name === 'master') return MAIN_COLOR;
  const hue = (hashString(name) * 137.508) % 360;
  return `hsl(${Math.round(hue)} 70% 62%)`;
}

export const DETACHED_COLOR = '#f0883e';
