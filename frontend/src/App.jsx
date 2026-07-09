import { useCallback, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useStore } from './store/useStore';
import { nodeTypes } from './nodes/RobotNode';
import { NODE_DEFINITIONS } from './nodes/nodeDefinitions';
import { useRosBridge } from './hooks/useRosBridge';
import NodePalette from './components/NodePalette';
import PropertiesPanel from './components/PropertiesPanel';
import Topbar from './components/Topbar';
import RobotVisualizer3D from './components/RobotVisualizer3D';
import ContextMenu from './components/ContextMenu';
import './index.css';

let dropNodeIdCounter = 100;

function App() {
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const onNodesChange = useStore((s) => s.onNodesChange);
  const onEdgesChange = useStore((s) => s.onEdgesChange);
  const onConnect = useStore((s) => s.onConnect);
  const addNode = useStore((s) => s.addNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const clearCanvas = useStore((s) => s.clearCanvas);
  const exportScenario = useStore((s) => s.exportScenario);
  const importScenario = useStore((s) => s.importScenario);
  const execStatus = useStore((s) => s.execStatus);
  const execMessage = useStore((s) => s.execMessage);
  const deleteNode = useStore((s) => s.deleteNode);
  const deleteEdge = useStore((s) => s.deleteEdge);

  // Kontext-Menü State
  const [ctxMenu, setCtxMenu] = useState(null); // { x, y, items }
  const closeCtxMenu = useCallback(() => setCtxMenu(null), []);

  const rosBridge = useRosBridge();
  const reactFlowWrapper = useRef(null);
  const dragTypeRef = useRef(null);
  const fileInputRef = useRef(null);

  // Drag aus Palette
  const onDragStart = useCallback((e, type) => {
    dragTypeRef.current = type;
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    const type = dragTypeRef.current;
    if (!type || !reactFlowWrapper.current) return;

    const bounds = reactFlowWrapper.current.getBoundingClientRect();
    const position = {
      x: e.clientX - bounds.left - 90,
      y: e.clientY - bounds.top - 40,
    };

    const def = NODE_DEFINITIONS[type];
    addNode(type, position, def.defaultData);
    dragTypeRef.current = null;
  }, [addNode]);

  // Node-Selektion
  const onNodeClick = useCallback((_, node) => {
    setSelectedNode(node.id);
  }, [setSelectedNode]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    closeCtxMenu();
  }, [setSelectedNode, closeCtxMenu]);

  // Rechtsklick auf Node
  const onNodeContextMenu = useCallback((e, node) => {
    e.preventDefault();
    setSelectedNode(node.id);
    const def = NODE_DEFINITIONS[node.type];
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          label: def?.label || node.type,
          icon: def?.icon || '⬡',
        },
        { separator: true },
        {
          label: 'Node löschen',
          icon: '🗑️',
          danger: true,
          onClick: () => deleteNode(node.id),
        },
      ],
    });
  }, [setSelectedNode, deleteNode]);

  // Rechtsklick auf Edge
  const onEdgeContextMenu = useCallback((e, edge) => {
    e.preventDefault();
    setCtxMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          label: 'Verbindung',
          icon: '↗',
        },
        { separator: true },
        {
          label: 'Verbindung löschen',
          icon: '✂️',
          danger: true,
          onClick: () => deleteEdge(edge.id),
        },
      ],
    });
  }, [deleteEdge]);

  // Run / Stop
  const handleRun = () => {
    const json = exportScenario();
    rosBridge.runScenario(json);
  };

  // Export (Download)
  const handleExport = () => {
    const json = exportScenario();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scenario_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import (File Upload)
  const handleImport = () => fileInputRef.current?.click();

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      importScenario(ev.target.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Status-Bar Text
  const statusText = {
    idle: 'Bereit',
    running: execMessage || 'Szenario läuft...',
    done: 'Fertig ✓',
    error: `Fehler: ${execMessage}`,
  }[execStatus] || 'Bereit';

  const statusDotClass = {
    idle: '',
    running: 'running',
    done: '',
    error: 'error',
  }[execStatus] || '';

  return (
    <div className="app">
      <Topbar
        onRun={handleRun}
        onStop={rosBridge.stopScenario}
        onExport={handleExport}
        onImport={handleImport}
        onClear={clearCanvas}
        rosBridge={rosBridge}
      />

      <NodePalette onDragStart={onDragStart} />

      <div
        className="canvas-wrapper"
        ref={reactFlowWrapper}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="flow-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onNodeContextMenu={onNodeContextMenu}
            onEdgeContextMenu={onEdgeContextMenu}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode="Delete"
            defaultEdgeOptions={{ type: 'smoothstep', animated: true }}
            style={{ background: 'transparent' }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color="rgba(148,163,184,0.15)"
            />
            <Controls />
            <MiniMap
              nodeColor={(n) => NODE_DEFINITIONS[n.type]?.color || '#3b82f6'}
              maskColor="rgba(10,14,26,0.8)"
            />
          </ReactFlow>
        </div>

        <RobotVisualizer3D />

        {/* Status Bar */}
        <div className="status-bar">
          <div className={`status-dot ${statusDotClass}`} />
          <span style={{ color: 'var(--text-secondary)' }}>{statusText}</span>
          <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>
            {nodes.length} Nodes · {edges.length} Verbindungen
          </span>
        </div>
      </div>

      <PropertiesPanel />

      {/* Kontext-Menü */}
      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={ctxMenu.items}
          onClose={closeCtxMenu}
        />
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={onFileChange}
        id="file-import-input"
      />
    </div>
  );
}

export default App;
