import { create } from 'zustand';
import { addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react';

let nodeIdCounter = 1;
const genId = () => `node_${nodeIdCounter++}`;

const initialNodes = [];
const initialEdges = [];

export const useStore = create((set, get) => ({
  // Szenario-Metadaten
  scenarioName: 'Neues Szenario',
  setScenarioName: (name) => set({ scenarioName: name }),

  // Nodes & Edges
  nodes: initialNodes,
  edges: initialEdges,

  onNodesChange: (changes) =>
    set({ nodes: applyNodeChanges(changes, get().nodes) }),
  onEdgesChange: (changes) =>
    set({ edges: applyEdgeChanges(changes, get().edges) }),
  onConnect: (connection) =>
    set({ edges: addEdge({ ...connection, animated: true, type: 'smoothstep' }, get().edges) }),

  // Node hinzufügen
  addNode: (type, position, defaultData) => {
    const id = genId();
    const newNode = {
      id,
      type,
      position,
      data: { ...defaultData },
    };
    set({ nodes: [...get().nodes, newNode] });
    return id;
  },

  // Node-Daten aktualisieren
  updateNodeData: (id, newData) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...newData } } : n
      ),
    });
  },

  // Ausgewählter Node
  selectedNodeId: null,
  setSelectedNode: (id) => set({ selectedNodeId: id }),

  getSelectedNode: () => {
    const { nodes, selectedNodeId } = get();
    return nodes.find((n) => n.id === selectedNodeId) || null;
  },

  // Alle Nodes löschen
  clearCanvas: () => set({ nodes: [], edges: [], selectedNodeId: null }),

  // Einzelnen Node löschen
  deleteNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
    })),

  // Einzelne Verbindung löschen
  deleteEdge: (id) =>
    set((s) => ({
      edges: s.edges.filter((e) => e.id !== id),
    })),

  // ROS2 Verbindungsstatus
  rosStatus: 'disconnected', // 'disconnected' | 'connected' | 'error'
  setRosStatus: (status) => set({ rosStatus: status }),

  // 3D View und Roboter-Gelenkzustände
  show3DView: true,
  setShow3DView: (show) => set({ show3DView: show }),
  jointStates: [0.0, -0.5, 0.0, -1.5, 0.0, 1.5, 0.0, 0.0, 0.0],
  setJointStates: (states) => set({ jointStates: states }),
  selectedJointIndex: null,
  setSelectedJointIndex: (index) => set({ selectedJointIndex: index }),

  // IK-Pick-Modus
  ikPickMode: false,
  setIkPickMode: (active) => set({ ikPickMode: active, pickedPoints: active ? [] : get().pickedPoints }),
  pickedPoints: [],           // max. 2 Einträge: [{x,y,z}, {x,y,z}]
  addPickedPoint: (pt) => {
    const pts = get().pickedPoints;
    if (pts.length >= 2) return;
    set({ pickedPoints: [...pts, pt] });
  },
  clearPickedPoints: () => set({ pickedPoints: [] }),
  pickHeight: 0.3,            // Höhe der Pick-Ebene in Meter (y-Achse)
  setPickHeight: (h) => set({ pickHeight: h }),
  updateSelectedNodeJoint: (index, val) => {
    const { selectedNodeId, nodes, updateNodeData } = get();
    if (!selectedNodeId) return;
    const node = nodes.find((n) => n.id === selectedNodeId);
    if (index === 'gripper') {
      if (node && node.type === 'gripper') {
        updateNodeData(selectedNodeId, { opening: parseFloat(val) });
      }
    } else if (node && node.type === 'move_j') {
      const pos = [...(node.data.positions || [0, 0, 0, 0, 0, 0])];
      if (index >= 0 && index < pos.length) {
        pos[index] = parseFloat(val);
        updateNodeData(selectedNodeId, { positions: pos });
      }
    }
  },

  addPathNodes: (qA, qB) => {
    const { addNode } = get();
    const startX = 150;
    const startY = 150;
    
    const idA = addNode('move_j', { x: startX, y: startY }, {
      label: 'Punkt A (IK Target)',
      joint_names: ['j1', 'j2', 'j3', 'j4', 'j5', 'j6'],
      positions: qA.slice(0, 6).map(p => parseFloat(p.toFixed(3))),
      duration: 2.5,
    });
    
    const idB = addNode('move_j', { x: startX + 260, y: startY }, {
      label: 'Punkt B (IK Target)',
      joint_names: ['j1', 'j2', 'j3', 'j4', 'j5', 'j6'],
      positions: qB.slice(0, 6).map(p => parseFloat(p.toFixed(3))),
      duration: 2.5,
    });
    
    // Verbinde die beiden generierten Nodes
    set((s) => ({
      edges: [...s.edges, { id: `edge_ik_${idA}_${idB}`, source: idA, target: idB, animated: true, type: 'smoothstep' }]
    }));
  },

  // Ausführungsstatus
  execStatus: 'idle', // 'idle' | 'running' | 'done' | 'error'
  execMessage: '',
  setExecStatus: (status, message = '') => set({ execStatus: status, execMessage: message }),

  // Szenario als JSON exportieren
  exportScenario: () => {
    const { nodes, edges, scenarioName } = get();
    return JSON.stringify({ name: scenarioName, nodes, edges }, null, 2);
  },

  // Szenario importieren
  importScenario: (jsonStr) => {
    try {
      const data = JSON.parse(jsonStr);
      set({
        scenarioName: data.name || 'Importiert',
        nodes: data.nodes || [],
        edges: data.edges || [],
        selectedNodeId: null,
      });
      return true;
    } catch {
      return false;
    }
  },
}));
