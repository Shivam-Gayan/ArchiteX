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
import { getIconComponent } from './utils/iconMap';
import { getEdgeColor } from './utils/edgeUtils';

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

  // React Flow state hooks
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { screenToFlowPosition } = useReactFlow();

  // Fetch node and edge schemas from backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [nodesRes, edgesRes] = await Promise.all([
          axios.get('http://localhost:4000/api/v1/node-types'),
          axios.get('http://localhost:4000/api/v1/edge-types'),
        ]);

        const fetchedNodes = nodesRes.data.nodeTypes || [];
        const fetchedEdges = edgesRes.data.edgeTypes || [];

        setNodeTypes(fetchedNodes);
        setEdgeTypes(fetchedEdges);

        if (fetchedEdges.length > 0) {
          setSelectedEdgeType(fetchedEdges[0].type);
        }

        setError(null);
      } catch (err) {
        console.error('Error fetching schemas from backend:', err);
        setError('Failed to fetch node/edge schemas from backend. Ensure server is running.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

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

  const activeEdgeColor = getEdgeColor(selectedEdgeType, edgeTypes);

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

          <div className="header-status">
            <span className="status-dot"></span>
            <span className="status-text">Backend Connected</span>
          </div>

          <button
            className="validate-btn"
            disabled={nodes.length === 0}
            title={nodes.length === 0 ? 'Add nodes to the canvas to validate' : 'Validate Architecture'}
          >
            <Icons.ShieldCheck size={16} />
            <span>Validate Architecture</span>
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

          {/* Bottom Diagnostics Panel */}
          <div className="diagnostics-panel">
            <div className="diagnostics-header">
              <div className="diagnostics-title">
                <Icons.Terminal size={16} />
                <span>Diagnostics & Rule Violations</span>
              </div>
              <div className="diagnostics-summary">
                <span className="summary-badge meta">Ready</span>
              </div>
            </div>
            <div className="diagnostics-body">
              <div className="diagnostics-placeholder">
                No diagnostics to display. Click &quot;Validate Architecture&quot; to run ArchQL rules.
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Properties Panel */}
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
      </main>
    </div>
  );
}

export default App;
