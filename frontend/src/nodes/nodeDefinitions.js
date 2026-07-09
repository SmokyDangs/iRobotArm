// Node-Definitionen: Typen, Farben, Icons, Felder
export const NODE_DEFINITIONS = {
  move_j: {
    label: 'Move Joint',
    type: 'move_j',
    icon: '🦾',
    color: '#3b82f6',
    description: 'Joint-Raum Bewegung',
    defaultData: {
      label: 'MoveJ',
      joint_names: ['j1','j2','j3','j4','j5','j6'],
      positions: [0, 0, 0, 0, 0, 0],
      duration: 2.0,
    },
  },
  move_l: {
    label: 'Move Linear',
    type: 'move_l',
    icon: '📐',
    color: '#06b6d4',
    description: 'Kartesische Bewegung',
    defaultData: {
      label: 'MoveL',
      x: 0.3, y: 0.0, z: 0.4,
      rx: 0, ry: 0, rz: 0,
      duration: 2.0,
    },
  },
  gripper: {
    label: 'Gripper',
    type: 'gripper',
    icon: '✊',
    color: '#f59e0b',
    description: 'Greifer steuern',
    defaultData: {
      label: 'Gripper',
      opening: 0.0,
      duration: 1.0,
    },
  },
  wait: {
    label: 'Wait',
    type: 'wait',
    icon: '⏱️',
    color: '#8b5cf6',
    description: 'Zeitverzögerung',
    defaultData: {
      label: 'Wait',
      duration: 1.0,
    },
  },
  loop: {
    label: 'Loop',
    type: 'loop',
    icon: '🔁',
    color: '#ec4899',
    description: 'Schleife',
    defaultData: {
      label: 'Loop',
      iterations: 3,
    },
  },
  condition: {
    label: 'Condition',
    type: 'condition',
    icon: '🔀',
    color: '#10b981',
    description: 'If/Else Verzweigung',
    defaultData: {
      label: 'Condition',
      topic: '/sensor/value',
      operator: '>',
      value: '0.5',
    },
  },
  publish: {
    label: 'Publish',
    type: 'publish',
    icon: '📡',
    color: '#6366f1',
    description: 'ROS2 Topic publizieren',
    defaultData: {
      label: 'Publish',
      topic: '/cmd',
      payload: 'hello',
    },
  },
  subscribe: {
    label: 'Subscribe',
    type: 'subscribe',
    icon: '📥',
    color: '#14b8a6',
    description: 'Auf Topic warten',
    defaultData: {
      label: 'Subscribe',
      topic: '/trigger',
      timeout: 10.0,
    },
  },
  action: {
    label: 'Action Client',
    type: 'action',
    icon: '⚡',
    color: '#ef4444',
    description: 'ROS2 Action ausführen',
    defaultData: {
      label: 'Action',
      action_name: '/move_action',
      goal: '{}',
    },
  },
};

export const PALETTE_GROUPS = [
  {
    title: 'Bewegung',
    types: ['move_j', 'move_l', 'gripper'],
  },
  {
    title: 'Ablaufsteuerung',
    types: ['wait', 'loop', 'condition'],
  },
  {
    title: 'ROS2 Kommunikation',
    types: ['publish', 'subscribe', 'action'],
  },
];
