import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

function CustomCommitNode({ data }) {
  const { shortHash, message, author, branches, isHead, detached, color } = data;

  return (
    <div
      className={`commit-node ${isHead ? 'commit-node--head' : ''}`}
      style={{ '--branch-color': color }}
      title={`${data.hash}\n${author}`}
    >
      <Handle type="target" position={Position.Left} className="commit-node__handle" />

      <div className="commit-node__labels">
        {isHead && (
          <span className="chip chip--head">{detached ? 'HEAD (detached)' : 'HEAD'}</span>
        )}
        {branches.map((branch) => (
          <span
            key={branch.name}
            className={`chip ${branch.current ? 'chip--current' : ''}`}
            style={{ '--chip-color': branch.color }}
          >
            {branch.current ? `HEAD → ${branch.name}` : branch.name}
          </span>
        ))}
      </div>

      <div className="commit-node__hash">{shortHash}</div>
      <div className="commit-node__message">{message}</div>

      <Handle type="source" position={Position.Right} className="commit-node__handle" />
    </div>
  );
}

export default memo(CustomCommitNode);
