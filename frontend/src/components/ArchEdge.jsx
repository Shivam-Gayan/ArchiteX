import { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react';

const ArchEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edgeColor = data?.color || style?.stroke || '#6366F1';
  const edgeType = data?.type || 'Traffic';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: edgeColor,
          strokeWidth: selected ? 2.5 : 2,
          filter: selected ? `drop-shadow(0 0 4px ${edgeColor})` : undefined,
          transition: 'stroke 0.2s, stroke-width 0.2s',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className={`arch-edge-label ${selected ? 'selected' : ''}`}
        >
          <span
            className="arch-edge-dot"
            style={{ backgroundColor: edgeColor }}
          />
          <span className="arch-edge-text">{edgeType}</span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

export default memo(ArchEdge);
