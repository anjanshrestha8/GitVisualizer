import { describe, expect, it } from 'vitest';
import { buildGraph } from './graph-builder.js';
import { layoutGraph } from './graph-layout.js';

const author = { name: 'D', email: 'd@x.y' };
const state = {
  repository: { initialized: true, name: 'r' },
  head: { type: 'branch', name: 'dev', commit: 'bbbbbbb1' },
  branches: [
    { name: 'dev', commit: 'bbbbbbb1', current: true },
    { name: 'main', commit: 'aaaaaaa1', current: false },
  ],
  commits: [
    { hash: 'bbbbbbb1', shortHash: 'bbbbbbb', message: 'two', parents: ['aaaaaaa1'], author, timestamp: 2 },
    { hash: 'aaaaaaa1', shortHash: 'aaaaaaa', message: 'one', parents: [], author, timestamp: 1 },
  ],
};

describe('graph', () => {
  it('builds nodes, labels, HEAD and edges', () => {
    const { nodes, edges } = buildGraph(state);
    expect(nodes).toHaveLength(2);
    expect(edges).toEqual([expect.objectContaining({ source: 'aaaaaaa1', target: 'bbbbbbb1' })]);
    const dev = nodes.find((n) => n.id === 'bbbbbbb1');
    expect(dev.data.isHead).toBe(true);
    expect(dev.data.branches.map((b) => b.name)).toEqual(['dev']);
    const main = nodes.find((n) => n.id === 'aaaaaaa1');
    expect(main.data.isHead).toBe(false);
    expect(main.data.branches.map((b) => b.name)).toEqual(['main']);
    expect(dev.data.color).not.toBe(main.data.color);
  });

  it('lays out parents left of children', () => {
    const { nodes, edges } = buildGraph(state);
    const laid = layoutGraph(nodes, edges);
    const x = (id) => laid.find((n) => n.id === id).position.x;
    expect(x('aaaaaaa1')).toBeLessThan(x('bbbbbbb1'));
  });
});
