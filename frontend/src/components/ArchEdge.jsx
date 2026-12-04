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

  const isViolated = Boolean(data?.violated);
  const severity = data?.severity ? String(data.severity).toUpperCase() : 'ERROR';
  const violationColor = severity === 'ERROR' ? '#ef4444' : '#f59e0b';
  const activeColor = isViolated ? violationColor : (data?.color || style?.stroke || '#6366F1');
  const edgeType = data?.type || 'Traffic';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: activeColor,
          strokeWidth: isViolated ? 3.5 : (selected ? 2.5 : 2),
          filter: isViolated
            ? `drop-shadow(0 0 6px ${violationColor})`
            : selected
            ? `drop-shadow(0 0 4px ${activeColor})`
            : undefined,
          transition: 'stroke 0.2s, stroke-width 0.2s, filter 0.2s',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className={`arch-edge-label ${selected ? 'selected' : ''} ${
            isViolated ? `violated-${severity.toLowerCase()}` : ''
          }`}
        >
          <span
            className="arch-edge-dot"
            style={{ backgroundColor: activeColor }}
          />
          <span className="arch-edge-text">
            {edgeType}
            {isViolated && ` [${severity}]`}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

export default memo(ArchEdge);
