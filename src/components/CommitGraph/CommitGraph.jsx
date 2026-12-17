import { useEffect, useMemo } from 'react';
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import CustomCommitNode from '../CustomCommitNode/CustomCommitNode.jsx';
import { buildGraph } from '../../visualization/graph-builder.js';
import { layoutGraph } from '../../visualization/graph-layout.js';

// Defined outside the component so React Flow doesn't re-register node types.
const nodeTypes = { commit: CustomCommitNode };

function Flow({ repoState }) {
  const { fitView } = useReactFlow();

  const { nodes, edges } = useMemo(() => {
    const graph = buildGraph(repoState);
    return { nodes: layoutGraph(graph.nodes, graph.edges), edges: graph.edges };
  }, [repoState]);

  // Re-frame the view whenever the set of commits or HEAD changes.
  const layoutKey = `${nodes.map((n) => n.id).join(',')}|${repoState.head.commit}`;
  useEffect(() => {
    const timer = setTimeout(() => fitView({ padding: 0.25, maxZoom: 1.1, duration: 300 }), 50);
    return () => clearTimeout(timer);
  }, [layoutKey, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      fitView
      minZoom={0.2}
      proOptions={{ hideAttribution: true }}
      colorMode="dark"
    >
      <Background gap={20} color="#21262d" />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

export default function CommitGraph({ repoState, loading }) {
  return (
    <section className="graph-panel" aria-label="Git graph">
      {repoState?.repository.initialized ? (
        <ReactFlowProvider>
          <Flow repoState={repoState} />
        </ReactFlowProvider>
      ) : (
        <div className="graph-panel__placeholder">
          {loading ? 'Initializing repository…' : 'No repository'}
        </div>
      )}
    </section>
  );
}
