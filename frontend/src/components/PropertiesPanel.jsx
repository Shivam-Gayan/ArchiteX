import { useState } from 'react';
import * as Icons from 'lucide-react';
import { getIconComponent } from '../utils/iconMap';
import { getEdgeColor } from '../utils/edgeUtils';

export default function PropertiesPanel({
  selectedElement,
  nodes,
  edges,
  edgeTypes,
  onUpdateNode,
  onUpdateEdge,
  onDeleteNode,
  onDeleteEdge,
  onReverseEdge,
  onOpenGuide,
}) {
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');

  // No selection placeholder
  if (!selectedElement) {
    return (
      <aside className="properties-panel">
        <div className="properties-header">
          <h2>Properties</h2>
          <p>Configure selected architecture component</p>
        </div>
        <div className="properties-content">
          <div className="properties-unselected">
            <Icons.SlidersHorizontal size={36} className="unselected-icon" />
            <p>Select a node or edge on the canvas to configure its properties</p>
          </div>
        </div>
      </aside>
    );
  }

  // Parse typed value (e.g. "true" -> boolean, "42" -> number)
  const parseValue = (valStr) => {
    const trimmed = String(valStr).trim();
    if (trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toLowerCase() === 'false') return false;
    if (!isNaN(trimmed) && trimmed !== '') return Number(trimmed);
    return trimmed;
  };

  // Node Selected
  if (selectedElement.type === 'node') {
    const node = nodes.find((n) => n.id === selectedElement.id);

    if (!node) {
      return (
        <aside className="properties-panel">
          <div className="properties-header">
            <h2>Properties</h2>
          </div>
          <div className="properties-content">
            <div className="properties-unselected">
              <p>Node no longer exists</p>
            </div>
          </div>
        </aside>
      );
    }

    const IconComp = getIconComponent(node.data?.icon || node.data?.type);
    const properties = node.data?.properties || {};

    const handleLabelChange = (e) => {
      onUpdateNode(node.id, {
        ...node.data,
        label: e.target.value,
      });
    };

    const handleAddProperty = (e) => {
      e.preventDefault();
      if (!newKey.trim()) return;

      const updated = {
        ...properties,
        [newKey.trim()]: parseValue(newVal),
      };

      onUpdateNode(node.id, {
        ...node.data,
        properties: updated,
      });

      setNewKey('');
      setNewVal('');
    };

    const handleDeleteProperty = (keyToDelete) => {
      const updated = { ...properties };
      delete updated[keyToDelete];
      onUpdateNode(node.id, {
        ...node.data,
        properties: updated,
      });
    };

    return (
      <aside className="properties-panel">
        <div className="properties-header">
          <h2>Node Properties</h2>
          <p>Inspect & customize component attributes</p>
        </div>

        <div className="properties-content">
          <div className="properties-group">
            {/* Component Title & Icon */}
            <div className="component-title">
              <div className="arch-node-icon-wrapper" style={{ width: 32, height: 32 }}>
                <IconComp size={18} />
              </div>
              <span>{node.data?.type}</span>
            </div>

            {/* Display Name Input */}
            <div className="form-field">
              <label>Display Label</label>
              <input
                type="text"
                value={node.data?.label || ''}
                onChange={handleLabelChange}
                placeholder="e.g. Primary DB, Payment Gateway"
              />
            </div>

            {/* Component Type (Read-only) */}
            <div className="form-field">
              <label>Component Type</label>
              <input
                type="text"
                className="disabled-input"
                value={node.data?.type || ''}
                disabled
              />
            </div>

            {/* Category */}
            <div className="form-field">
              <label>Category</label>
              <input
                type="text"
                className="disabled-input"
                value={node.data?.category || 'compute'}
                disabled
              />
            </div>

            <hr className="divider" />

            {/* Custom Properties (ArchQL Attributes) */}
            <div className="properties-sub-header">
              <h3>Custom Properties</h3>
              <p>Key-values evaluated by ArchQL rule conditions</p>
            </div>

            <div className="properties-kvs">
              {Object.keys(properties).length === 0 ? (
                <div className="empty-properties">No custom properties set</div>
              ) : (
                Object.entries(properties).map(([k, v]) => (
                  <div key={k} className="kv-row">
                    <span className="kv-key" title={k}>{k}</span>
                    <span className="kv-val" title={String(v)}>
                      {typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v)}
                    </span>
                    <button
                      className="delete-kv-btn"
                      onClick={() => handleDeleteProperty(k)}
                      title={`Remove ${k}`}
                    >
                      <Icons.Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}

              {/* Add Property Form */}
              <form className="add-property-form" onSubmit={handleAddProperty}>
                <input
                  type="text"
                  placeholder="Key (e.g. public)"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Value (e.g. true)"
                  value={newVal}
                  onChange={(e) => setNewVal(e.target.value)}
                />
                <button type="submit" className="add-prop-btn" disabled={!newKey.trim()}>
                  Add
                </button>
              </form>
            </div>

            <hr className="divider" />

            {/* Delete Component Button */}
            <button
              className="delete-component-btn"
              onClick={() => onDeleteNode(node.id)}
            >
              <Icons.Trash2 size={15} />
              <span>Delete Node</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // Edge Selected
  if (selectedElement.type === 'edge') {
    const edge = edges.find((e) => e.id === selectedElement.id);

    if (!edge) {
      return (
        <aside className="properties-panel">
          <div className="properties-header">
            <h2>Properties</h2>
          </div>
          <div className="properties-content">
            <div className="properties-unselected">
              <p>Edge no longer exists</p>
            </div>
          </div>
        </aside>
      );
    }

    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    const properties = edge.data?.properties || {};
    const currentEdgeType = edge.data?.type || 'Traffic';

    const handleTypeChange = (e) => {
      const newType = e.target.value;
      const newColor = getEdgeColor(newType, edgeTypes);
      onUpdateEdge(edge.id, {
        ...edge.data,
        type: newType,
        color: newColor,
      });
    };

    const handleAddEdgeProperty = (e) => {
      e.preventDefault();
      if (!newKey.trim()) return;

      const updated = {
        ...properties,
        [newKey.trim()]: parseValue(newVal),
      };

      onUpdateEdge(edge.id, {
        ...edge.data,
        properties: updated,
      });

      setNewKey('');
      setNewVal('');
    };

    const handleDeleteEdgeProperty = (keyToDelete) => {
      const updated = { ...properties };
      delete updated[keyToDelete];
      onUpdateEdge(edge.id, {
        ...edge.data,
        properties: updated,
      });
    };

    return (
      <aside className="properties-panel">
        <div className="properties-header">
          <h2>Edge Properties</h2>
          <p>Configure relationship & connection semantics</p>
        </div>

        <div className="properties-content">
          <div className="properties-group">
            <div className="component-title">
              <Icons.GitCommit size={18} style={{ color: getEdgeColor(currentEdgeType, edgeTypes) }} />
              <span>Connection: {currentEdgeType}</span>
            </div>

            {/* Edge Type Selector */}
            <div className="form-field">
              <label>Edge Type</label>
              <select value={currentEdgeType} onChange={handleTypeChange}>
                {edgeTypes.map((et) => (
                  <option key={et.type} value={et.type}>
                    {et.label || et.type}
                  </option>
                ))}
              </select>
            </div>

            {/* Connected Endpoints */}
            <div className="form-field">
              <label>From Source (Caller / Initiator)</label>
              <input
                type="text"
                className="disabled-input"
                value={sourceNode ? `${sourceNode.data?.label || sourceNode.data?.type} (${sourceNode.data?.type})` : edge.source}
                disabled
              />
            </div>

            <div className="form-field">
              <label>To Target (Callee / Receiver)</label>
              <input
                type="text"
                className="disabled-input"
                value={targetNode ? `${targetNode.data?.label || targetNode.data?.type} (${targetNode.data?.type})` : edge.target}
                disabled
              />
            </div>

            {/* Visual Direction Indicator & Reverse Button */}
            <div className="edge-direction-card">
              <div className="edge-direction-flow">
                <span className="direction-endpoint" title={sourceNode?.data?.label || edge.source}>
                  {sourceNode?.data?.label || sourceNode?.data?.type || 'Source'}
                </span>
                <span className="direction-arrow">➔</span>
                <span className="direction-endpoint" title={targetNode?.data?.label || edge.target}>
                  {targetNode?.data?.label || targetNode?.data?.type || 'Target'}
                </span>
              </div>
              {onReverseEdge && (
                <button
                  type="button"
                  className="reverse-edge-btn"
                  onClick={() => onReverseEdge(edge.id)}
                  title="Reverse connection direction (swaps source and target)"
                >
                  <Icons.ArrowLeftRight size={13} />
                  <span>Reverse Direction (Flip Arrow)</span>
                </button>
              )}
            </div>

            {/* Edge Direction Tip Box */}
            <div className="edge-direction-tip">
              <Icons.Info size={14} className="tip-icon" />
              <div className="tip-content">
                <span>In ArchQL, arrow direction matters! E.g. Servers emit traces <strong>TO</strong> Tracing (<code>Server ➔ Tracing</code>).</span>
                {onOpenGuide && (
                  <button type="button" className="tip-guide-link" onClick={onOpenGuide}>
                    View Edge Connection Guide ➔
                  </button>
                )}
              </div>
            </div>

            <hr className="divider" />

            {/* Custom Edge Properties */}
            <div className="properties-sub-header">
              <h3>Connection Properties</h3>
              <p>Network & protocol settings (e.g. encrypted: true)</p>
            </div>

            <div className="properties-kvs">
              {Object.keys(properties).length === 0 ? (
                <div className="empty-properties">No connection properties set</div>
              ) : (
                Object.entries(properties).map(([k, v]) => (
                  <div key={k} className="kv-row">
                    <span className="kv-key" title={k}>{k}</span>
                    <span className="kv-val" title={String(v)}>
                      {typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v)}
                    </span>
                    <button
                      className="delete-kv-btn"
                      onClick={() => handleDeleteEdgeProperty(k)}
                      title={`Remove ${k}`}
                    >
                      <Icons.Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}

              <form className="add-property-form" onSubmit={handleAddEdgeProperty}>
                <input
                  type="text"
                  placeholder="Key (e.g. encrypted)"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Value (e.g. true)"
                  value={newVal}
                  onChange={(e) => setNewVal(e.target.value)}
                />
                <button type="submit" className="add-prop-btn" disabled={!newKey.trim()}>
                  Add
                </button>
              </form>
            </div>

            <hr className="divider" />

            {/* Delete Edge Button */}
            <button
              className="delete-component-btn"
              onClick={() => onDeleteEdge(edge.id)}
            >
              <Icons.Trash2 size={15} />
              <span>Delete Connection</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return null;
}
