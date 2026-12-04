import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { getIconComponent } from '../utils/iconMap';
import * as Icons from 'lucide-react';

const ArchNode = ({ data, selected }) => {
  const IconComponent = getIconComponent(data?.icon || data?.type);
  const isViolated = Boolean(data?.violated);
  const severity = data?.severity ? String(data.severity).toUpperCase() : 'ERROR';

  return (
    <div
      className={`arch-node ${selected ? 'selected' : ''} ${
        isViolated ? `violated-${severity.toLowerCase()}` : ''
      }`}
    >
      {/* Target connection handles */}
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="target" position={Position.Left} id="left" />

      {/* Node Header / Content */}
      <div className="arch-node-body">
        <div className="arch-node-icon-wrapper">
          <IconComponent size={20} />
        </div>

        <div className="arch-node-content">
          <div className="arch-node-title" title={data?.label || data?.type}>
            {data?.label || data?.type || 'Component'}
          </div>
          <div className="arch-node-subtitle">
            {data?.type || 'Node'}
          </div>
        </div>
      </div>

      {/* Violation Overlay Badge */}
      {isViolated && (
        <div className={`arch-node-violation-badge badge-${severity.toLowerCase()}`}>
          {severity === 'ERROR' ? (
            <Icons.AlertCircle size={11} />
          ) : (
            <Icons.AlertTriangle size={11} />
          )}
          <span>{severity}</span>
        </div>
      )}

      {/* Source connection handles */}
      <Handle type="source" position={Position.Right} id="right" />
      <Handle type="source" position={Position.Bottom} id="bottom" />
    </div>
  );
};

export default memo(ArchNode);
