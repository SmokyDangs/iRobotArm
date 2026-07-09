import { PALETTE_GROUPS, NODE_DEFINITIONS } from '../nodes/nodeDefinitions';
import { useStore } from '../store/useStore';

export default function NodePalette({ onDragStart }) {
  const selectedJointIndex = useStore((s) => s.selectedJointIndex);
  const setSelectedJointIndex = useStore((s) => s.setSelectedJointIndex);

  const isJoint = typeof selectedJointIndex === 'number';

  const filteredGroups = isJoint
    ? [
        {
          title: `Gefiltert: Gelenk ${selectedJointIndex + 1} Bewegung`,
          types: ['move_j', 'move_l']
        }
      ]
    : selectedJointIndex === 'gripper'
      ? [
          {
            title: 'Gefiltert: Greifer-Aktionen',
            types: ['gripper']
          }
        ]
      : PALETTE_GROUPS;

  return (
    <div className="sidebar-left">
      <div className="sidebar-section">
        <div className="sidebar-title">Node Palette</div>
      </div>

      {selectedJointIndex !== null && (
        <div style={{ padding: '0 16px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: 11,
              color: isJoint ? 'var(--accent-blue)' : 'var(--accent-orange)',
              fontWeight: 600
            }}
          >
            {isJoint ? `🦾 Gelenk ${selectedJointIndex + 1} ausgewählt` : '✊ Greifer ausgewählt'}
          </span>
          <button
            onClick={() => setSelectedJointIndex(null)}
            style={{
              background: isJoint ? 'rgba(59,130,246,0.1)' : 'rgba(245,158,11,0.1)',
              border: isJoint ? '1px solid rgba(59,130,246,0.2)' : '1px solid rgba(245,158,11,0.2)',
              color: isJoint ? 'var(--accent-blue)' : 'var(--accent-orange)',
              cursor: 'pointer',
              fontSize: 10,
              padding: '2px 6px',
              borderRadius: 4
            }}
          >
            Alle anzeigen
          </button>
        </div>
      )}

      <div className="node-palette">
        {filteredGroups.map((group) => (
          <div key={group.title}>
            <div className="sidebar-title" style={{ marginBottom: 6, paddingTop: 4 }}>{group.title}</div>
            {group.types.map((type) => {
              const def = NODE_DEFINITIONS[type];
              const isActiveFilter = (isJoint && (type === 'move_j' || type === 'move_l')) ||
                                    (selectedJointIndex === 'gripper' && type === 'gripper');
              return (
                <div
                  key={type}
                  className="palette-item"
                  draggable
                  onDragStart={(e) => onDragStart(e, type)}
                  style={{
                    borderColor: isActiveFilter
                      ? (isJoint ? 'var(--accent-blue)' : 'var(--accent-orange)')
                      : 'var(--border-subtle)',
                    boxShadow: isActiveFilter
                      ? `0 0 10px ${isJoint ? 'rgba(59,130,246,0.15)' : 'rgba(245,158,11,0.15)'}`
                      : 'none'
                  }}
                >
                  <div
                    className="palette-icon"
                    style={{ background: `color-mix(in srgb, ${def.color} 20%, transparent)` }}
                  >
                    {def.icon}
                  </div>
                  <div className="palette-info">
                    <div className="palette-name">{def.label}</div>
                    <div className="palette-desc">{def.description}</div>
                  </div>
                </div>
              );
            })}
            <div style={{ height: 12 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
