import dagre from '@dagrejs/dagre';

export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 120;

/** Positions nodes with Dagre. Returns new node objects; inputs are not mutated. */
export function layoutGraph(nodes, edges, { direction = 'LR', nodeWidth = NODE_WIDTH, nodeHeight = NODE_HEIGHT } = {}) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: direction, nodesep: 50, ranksep: 90, marginx: 20, marginy: 20 });

  for (const node of nodes) graph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  for (const edge of edges) graph.setEdge(edge.source, edge.target);

  dagre.layout(graph);

  const horizontal = direction === 'LR' || direction === 'RL';
  return nodes.map((node) => {
    const { x, y } = graph.node(node.id);
    return {
      ...node,
      position: { x: x - nodeWidth / 2, y: y - nodeHeight / 2 },
      sourcePosition: horizontal ? 'right' : 'bottom',
      targetPosition: horizontal ? 'left' : 'top',
      width: nodeWidth,
      height: nodeHeight,
    };
  });
}
