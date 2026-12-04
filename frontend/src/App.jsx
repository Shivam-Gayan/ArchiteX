import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import * as Icons from 'lucide-react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  addEdge,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './App.css';

import ArchNode from './components/ArchNode';
import ArchEdge from './components/ArchEdge';
import PropertiesPanel from './components/PropertiesPanel';
import DiagnosticsPanel from './components/DiagnosticsPanel';
import SimulationPanel, { buildDefaultSimulationValues } from './components/SimulationPanel';
import ConnectionGuideModal from './components/ConnectionGuideModal';
import { getIconComponent } from './utils/iconMap';
import { getEdgeColor } from './utils/edgeUtils';
import { buildValidatePayload } from './utils/graphMapper';

// Registered custom React Flow node & edge renderers (defined outside to avoid re-creation)
const nodeTypesConfig = {
  archNode: ArchNode,
};

const edgeTypesConfig = {
  archEdge: ArchEdge,
};

// Pretty category label mapper
const getCategoryLabel = (category) => {
  const categories = {
    compute: 'Compute Nodes',
    networking: 'Networking & Routing',
    data: 'Storage & Databases',
    messaging: 'Queues & Streaming',
    observability: 'Observability',
    security: 'Security & Compliance',
  };
  return categories[category?.toLowerCase()] || category;
};

function App() {
  const [nodeTypes, setNodeTypes] = useState([]);
  const [edgeTypes, setEdgeTypes] = useState([]);
  const [selectedEdgeType, setSelectedEdgeType] = useState('Traffic');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Backend health status — Phase 5 Step 10
  const [backendStatus, setBackendStatus] = useState('checking'); // 'online' | 'offline' | 'checking'

  // React Flow state hooks
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { screenToFlowPosition } = useReactFlow();

  // Selection state — Phase 3
  const [selectedElement, setSelectedElement] = useState(null); // { type: 'node' | 'edge', id: string }

  // Validation state — Phase 4
  const [validating, setValidating] = useState(false);
  const [violations, setViolations] = useState([]);
  const [validationMeta, setValidationMeta] = useState(null);
  const [hasValidated, setHasValidated] = useState(false);

  // Phase 5: Simulation slider state
  const [simulationValues, setSimulationValues] = useState(buildDefaultSimulationValues);
  const [simulationRules, setSimulationRules] = useState([]); // rules with hasSimulation: true

  // Connection & Architecture Guide Modal state
  const [showHelpGuide, setShowHelpGuide] = useState(false);

  // Ping backend /health on mount
  useEffect(() => {
    axios
      .get('http://localhost:4000/api/v1/health')
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'));
  }, []);

  // Fetch node types, edge types, AND rules (for simulation) in one bootstrap call
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [nodesRes, edgesRes, rulesRes] = await Promise.all([
          axios.get('http://localhost:4000/api/v1/node-types'),
          axios.get('http://localhost:4000/api/v1/edge-types'),
          axios.get('http://localhost:4000/api/v1/rules'),
        ]);

        const fetchedNodes = nodesRes.data.nodeTypes || [];
        const fetchedEdges = edgesRes.data.edgeTypes || [];
        const fetchedRules = rulesRes.data.rules || [];

        setNodeTypes(fetchedNodes);
        setEdgeTypes(fetchedEdges);
        // Phase 5: surface only rules that declare SIMULATE clauses
        setSimulationRules(fetchedRules.filter((r) => r.hasSimulation));

        if (fetchedEdges.length > 0) {
          setSelectedEdgeType(fetchedEdges[0].type);
        }

        setError(null);
        setBackendStatus('online');
      } catch (err) {
        console.error('Error fetching schemas from backend:', err);
        setError('Failed to connect to backend. Ensure the server is running on port 4000.');
        setBackendStatus('offline');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Clear stale violations when graph topology changes
  useEffect(() => {
    if (hasValidated) {
      setViolations([]);
      setValidationMeta(null);
      setHasValidated(false);
      setNodes((nds) =>
        nds.map((n) => ({ ...n, data: { ...n.data, violated: false, severity: null } }))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length, edges.length]);

  // Phase 5: Keyboard shortcut — Delete or Backspace removes selected element
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't fire when typing in an input / textarea
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selectedElement) return;
        e.preventDefault();
        if (selectedElement.type === 'node') {
          setNodes((nds) => nds.filter((n) => n.id !== selectedElement.id));
          setEdges((eds) =>
            eds.filter(
              (edge) => edge.source !== selectedElement.id && edge.target !== selectedElement.id
            )
          );
        } else if (selectedElement.type === 'edge') {
          setEdges((eds) => eds.filter((e) => e.id !== selectedElement.id));
        }
        setSelectedElement(null);
      }

      // Ctrl+Z — undo is handled natively by React Flow's history (no-op here)
      // Escape — deselect
      if (e.key === 'Escape') {
        setSelectedElement(null);
        setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElement, setNodes, setEdges]);

  // Filter nodes based on search query
  const filteredNodes = useMemo(() => {
    return nodeTypes.filter(
      (node) =>
        node.label?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (node.description && node.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [nodeTypes, searchQuery]);

  // Group nodes by category
  const groupedNodes = useMemo(() => {
    return filteredNodes.reduce((acc, node) => {
      const cat = node.category || 'other';
      if (!acc[cat]) {
        acc[cat] = [];
      }
      acc[cat].push(node);
      return acc;
    }, {});
  }, [filteredNodes]);

  // Handle Drag Start from palette
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  // Drag over canvas handler
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Drop onto canvas handler
  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const schema = nodeTypes.find((n) => n.type === type);
      const label = schema ? schema.label : type;
      const category = schema ? schema.category : 'compute';
      const icon = schema ? schema.icon : 'server';

      const newNode = {
        id: crypto.randomUUID(),
        type: 'archNode',
        position,
        data: {
          type,
          label,
          category,
          icon,
          properties: {},
          violated: false,
          severity: null,
        },
      };

      setNodes((nds) => [...nds, newNode]);
    },
    [screenToFlowPosition, nodeTypes, setNodes]
  );

  // Connect nodes handler with strongly-typed color-coded edges
  const onConnect = useCallback(
    (params) => {
      const edgeColor = getEdgeColor(selectedEdgeType, edgeTypes);

      setEdges((eds) =>
        addEdge(
          {
            ...params,
            id: crypto.randomUUID(),
            type: 'archEdge',
            data: {
              type: selectedEdgeType,
              color: edgeColor,
              properties: {},
            },
            markerEnd: {
              type: 'arrowclosed',
              color: edgeColor,
            },
          },
          eds
        )
      );
    },
    [selectedEdgeType, edgeTypes, setEdges]
  );

  // Canvas selection callbacks — Phase 3
  const onNodeClick = useCallback((_, node) => {
    setSelectedElement({ type: 'node', id: node.id });
  }, []);

  const onEdgeClick = useCallback((_, edge) => {
    setSelectedElement({ type: 'edge', id: edge.id });
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedElement(null);
  }, []);

  // PropertiesPanel callbacks
  const handleUpdateNode = useCallback(
    (nodeId, newData) => {
      setNodes((nds) => nds.map((n) => (n.id === nodeId ? { ...n, data: newData } : n)));
    },
    [setNodes]
  );

  const handleUpdateEdge = useCallback(
    (edgeId, newData) => {
      const newColor = newData.color || getEdgeColor(newData.type, edgeTypes);
      setEdges((eds) =>
        eds.map((e) =>
          e.id === edgeId
            ? { ...e, data: { ...newData, color: newColor }, markerEnd: { type: 'arrowclosed', color: newColor } }
            : e
        )
      );
    },
    [setEdges, edgeTypes]
  );

  const handleDeleteNode = useCallback(
    (nodeId) => {
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      setSelectedElement(null);
    },
    [setNodes, setEdges]
  );

  const handleDeleteEdge = useCallback(
    (edgeId) => {
      setEdges((eds) => eds.filter((e) => e.id !== edgeId));
      setSelectedElement(null);
    },
    [setEdges]
  );

  // Reverse / Flip edge direction (swaps source and target)
  const handleReverseEdge = useCallback(
    (edgeId) => {
      setEdges((eds) =>
        eds.map((e) => {
          if (e.id !== edgeId) return e;
          return {
            ...e,
            source: e.target,
            target: e.source,
            sourceHandle: null,
            targetHandle: null,
          };
        })
      );
    },
    [setEdges]
  );

  // Phase 5: Simulation slider change handler
  const handleSimulationChange = useCallback((varName, value) => {
    setSimulationValues((prev) => ({ ...prev, [varName]: value }));
  }, []);

  // Phase 5: Clear canvas
  const handleClearCanvas = useCallback(() => {
    if (nodes.length === 0) return;
    if (!window.confirm('Clear the canvas? All nodes and edges will be removed.')) return;
    setNodes([]);
    setEdges([]);
    setSelectedElement(null);
    setViolations([]);
    setValidationMeta(null);
    setHasValidated(false);
  }, [nodes.length, setNodes, setEdges]);

  // Phase 5: Export graph as JSON
  const handleExportJSON = useCallback(() => {
    if (nodes.length === 0) return;
    const payload = buildValidatePayload(nodes, edges);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `architex-graph-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges]);

  // Validate Architecture — Phase 4 Step 8 + Phase 5 simulation injection
  const handleValidate = useCallback(async () => {
    if (nodes.length === 0) return;
    setValidating(true);
    try {
      // Phase 5: inject simulationValues only when simulation rules are loaded
      const activeSimulation = simulationRules.length > 0 ? simulationValues : null;
      const payload = buildValidatePayload(nodes, edges, activeSimulation);
      const { data } = await axios.post('http://localhost:4000/api/v1/validate', payload);

      const receivedViolations = data.violations || [];
      setViolations(receivedViolations);
      setValidationMeta(data.meta || null);
      setHasValidated(true);

      // Build a map: nodeId → worst severity (ERROR trumps WARNING)
      const violationsByNode = new Map();
      for (const v of receivedViolations) {
        for (const nid of v.highlightedNodeIds || []) {
          const existing = violationsByNode.get(nid);
          if (!existing || v.severity === 'ERROR') {
            violationsByNode.set(nid, v.severity);
          }
        }
      }

      // Apply violation highlighting to canvas nodes
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: {
            ...n.data,
            violated: violationsByNode.has(n.id),
            severity: violationsByNode.get(n.id) || null,
          },
        }))
      );
    } catch (err) {
      console.error('Validation failed:', err);
      const serverMsg = err?.response?.data?.error?.message;
      const details = err?.response?.data?.error?.details;
      const detailMsg = details?.map((d) => `${d.field}: ${d.issue}`).join('\n');
      alert(
        `Validation error: ${serverMsg || err.message || 'Unknown error — is the backend running?'}` +
          (detailMsg ? `\n\nDetails:\n${detailMsg}` : '')
      );
    } finally {
      setValidating(false);
    }
  }, [nodes, edges, simulationValues, simulationRules.length, setNodes]);

  // Clicking a violation in DiagnosticsPanel → highlight affected nodes on canvas
  const handleSelectViolation = useCallback(
    (violation) => {
      if (!violation?.highlightedNodeIds?.length) return;
      const ids = new Set(violation.highlightedNodeIds);
      setSelectedElement(null);
      setNodes((nds) =>
        nds.map((n) => ({ ...n, selected: ids.has(n.id) }))
      );
    },
    [setNodes]
  );

  const activeEdgeColor = getEdgeColor(selectedEdgeType, edgeTypes);

  // Backend status indicator config
  const statusLabel =
    backendStatus === 'online'
      ? 'Backend Connected'
      : backendStatus === 'offline'
      ? 'Backend Offline'
      : 'Connecting...';

  // Graph stats for header display
  const graphStats = nodes.length > 0 || edges.length > 0
    ? `${nodes.length} node${nodes.length !== 1 ? 's' : ''} · ${edges.length} edge${edges.length !== 1 ? 's' : ''}`
    : null;

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon">▲</div>
          <span className="logo-text">ArchiteX</span>
          <span className="logo-badge">v1.0.0</span>
        </div>

        <div className="header-actions">
          {/* Graph stats chip */}
          {graphStats && (
            <div className="graph-stats-chip" title="Current canvas node and edge count">
              <Icons.Network size={12} />
              <span>{graphStats}</span>
            </div>
          )}

          {/* Active Edge Type Selector */}
          {edgeTypes.length > 0 && (
            <div
              className="edge-selector-wrapper"
              title="Select the connection type to draw between components"
            >
              <span className="edge-selector-label">Edge:</span>
              <span
                className="arch-edge-dot"
                style={{ backgroundColor: activeEdgeColor }}
              />
              <select
                className="edge-select"
                value={selectedEdgeType}
                onChange={(e) => setSelectedEdgeType(e.target.value)}
              >
                {edgeTypes.map((et) => (
                  <option key={et.type} value={et.type}>
                    {et.label || et.type}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Clear canvas button */}
          {nodes.length > 0 && (
            <button
              className="icon-action-btn"
              onClick={handleClearCanvas}
              title="Clear canvas (removes all nodes and edges)"
            >
              <Icons.Trash2 size={15} />
            </button>
          )}

          {/* Export JSON button */}
          {nodes.length > 0 && (
            <button
              className="icon-action-btn"
              onClick={handleExportJSON}
              title="Export graph as JSON (POST /validate payload format)"
            >
              <Icons.Download size={15} />
            </button>
          )}

          {/* Edge Connection & Architecture Guide Button */}
          <button
            className="guide-btn"
            onClick={() => setShowHelpGuide(true)}
            title="Open Edge Connection & Architecture Rules Guide"
          >
            <Icons.Compass size={15} />
            <span>Connection Guide</span>
          </button>

          <div className={`header-status status-${backendStatus}`}>
            <span className={`status-dot status-dot-${backendStatus}`}></span>
            <span className="status-text">{statusLabel}</span>
          </div>

          <button
            className="validate-btn"
            onClick={handleValidate}
            disabled={validating || nodes.length === 0}
            title={
              nodes.length === 0
                ? 'Add nodes to the canvas to validate'
                : 'Run ArchQL rules against the current architecture — simulation values injected'
            }
          >
            {validating ? (
              <Icons.Loader2 size={16} className="spinner" />
            ) : (
              <Icons.ShieldCheck size={16} />
            )}
            <span>{validating ? 'Validating...' : 'Validate Architecture'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace: 3-column layout */}
      <main className="main-content">
        {/* Left Column: Sidebar Component Palette */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <h2>Component Palette</h2>
            <p>Drag elements onto the canvas</p>
          </div>

          <div className="sidebar-search">
            <div className="search-input-wrapper">
              <Icons.Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search components..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="sidebar-scrollable">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                Loading palette...
              </div>
            ) : error ? (
              <div style={{ padding: '10px', color: 'var(--error)', fontSize: '13px' }}>
                {error}
              </div>
            ) : Object.keys(groupedNodes).length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                No components found
              </div>
            ) : (
              Object.entries(groupedNodes).map(([category, nodesList]) => (
                <div key={category} className="sidebar-group">
                  <div className="sidebar-group-title">
                    {getCategoryLabel(category)}
                  </div>
                  <div className="node-palette-list">
                    {nodesList.map((node) => {
                      const IconComponent = getIconComponent(node.icon);
                      return (
                        <div
                          key={node.type}
                          className="node-palette-item"
                          draggable
                          onDragStart={(e) => onDragStart(e, node.type)}
                        >
                          <div className="node-icon-wrapper">
                            <IconComponent size={20} />
                          </div>
                          <div className="node-details">
                            <div className="node-label">{node.label}</div>
                            <div className="node-desc">{node.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Phase 5: Simulation Sliders — shown below palette when hasSimulation rules loaded */}
          <SimulationPanel
            simulationRules={simulationRules}
            simulationValues={simulationValues}
            onSimulationChange={handleSimulationChange}
          />
        </aside>

        {/* Center Column: Canvas Wrapper with Canvas Container + Diagnostics Panel */}
        <div className="canvas-wrapper">
          <div
            className="canvas-container"
            onDragOver={onDragOver}
            onDrop={onDrop}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypesConfig}
              edgeTypes={edgeTypesConfig}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClick}
              fitView
              colorMode="dark"
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.2}
                color="#222530"
              />
              <Controls position="bottom-right" />
            </ReactFlow>

            {nodes.length === 0 && (
              <div className="canvas-empty-state">
                <Icons.MousePointerClick size={32} className="empty-icon" />
                <h3>Canvas is empty</h3>
                <p>Drag and drop components from the palette on the left to start modeling your architecture.</p>
              </div>
            )}
          </div>

          {/* Bottom Diagnostics Panel — Phase 4 Step 9 */}
          <DiagnosticsPanel
            violations={violations}
            validationMeta={validationMeta}
            hasValidated={hasValidated}
            validating={validating}
            onSelectViolation={handleSelectViolation}
          />
        </div>

        {/* Right Column: Properties Panel — Phase 3 Step 6 */}
        <PropertiesPanel
          selectedElement={selectedElement}
          nodes={nodes}
          edges={edges}
          edgeTypes={edgeTypes}
          onUpdateNode={handleUpdateNode}
          onUpdateEdge={handleUpdateEdge}
          onDeleteNode={handleDeleteNode}
          onDeleteEdge={handleDeleteEdge}
          onReverseEdge={handleReverseEdge}
          onOpenGuide={() => setShowHelpGuide(true)}
        />
      </main>

      {/* Edge Connection & Rules Guide Modal */}
      <ConnectionGuideModal
        isOpen={showHelpGuide}
        onClose={() => setShowHelpGuide(false)}
      />
    </div>
  );
}

export default App;
