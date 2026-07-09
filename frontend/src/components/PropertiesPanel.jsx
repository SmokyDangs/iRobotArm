import { NODE_DEFINITIONS } from '../nodes/nodeDefinitions';
import { useStore } from '../store/useStore';

export default function PropertiesPanel() {
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const nodes = useStore((s) => s.nodes);
  const updateNodeData = useStore((s) => s.updateNodeData);

  const node = nodes.find((n) => n.id === selectedNodeId);

  if (!node) {
    return (
      <div className="sidebar-right slide-in">
        <div className="sidebar-section">
          <div className="sidebar-title">Eigenschaften</div>
        </div>
        <div className="props-empty">
          <div className="props-empty-icon">🎛️</div>
          <div>Node auswählen um<br />Eigenschaften zu bearbeiten</div>
        </div>
      </div>
    );
  }

  const def = NODE_DEFINITIONS[node.type] || {};
  const d = node.data;

  const update = (key, value) => updateNodeData(node.id, { [key]: value });

  return (
    <div className="sidebar-right slide-in">
      <div className="sidebar-section">
        <div className="sidebar-title">Eigenschaften</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>{def.icon}</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{def.label}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{node.id}</div>
          </div>
        </div>
      </div>

      <div className="props-panel">
        {/* Label */}
        <div className="prop-group">
          <div className="prop-group-title">Allgemein</div>
          <div className="prop-field">
            <label className="prop-label">Label</label>
            <input className="prop-input" value={d.label || ''} onChange={(e) => update('label', e.target.value)} />
          </div>
        </div>

        {/* MoveJ */}
        {node.type === 'move_j' && (
          <div className="prop-group">
            <div className="prop-group-title">Joint-Positionen (rad)</div>
            <div className="prop-input-row">
              {(d.positions || [0,0,0,0,0,0]).map((p, i) => (
                <div key={i} className="prop-field">
                  <label className="prop-label">J{i+1}</label>
                  <input
                    className="prop-input mono"
                    type="number"
                    step="0.01"
                    value={p}
                    onChange={(e) => {
                      const pos = [...(d.positions || [])];
                      pos[i] = parseFloat(e.target.value) || 0;
                      update('positions', pos);
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="prop-field">
              <label className="prop-label">Dauer (s)</label>
              <input className="prop-input" type="number" step="0.1" value={d.duration} onChange={(e) => update('duration', parseFloat(e.target.value))} />
            </div>
          </div>
        )}

        {/* MoveL */}
        {node.type === 'move_l' && (
          <div className="prop-group">
            <div className="prop-group-title">Kartesische Position (m)</div>
            {['x','y','z'].map((axis) => (
              <div className="prop-field" key={axis}>
                <label className="prop-label">{axis.toUpperCase()}</label>
                <input className="prop-input" type="number" step="0.01" value={d[axis] || 0} onChange={(e) => update(axis, parseFloat(e.target.value))} />
              </div>
            ))}
            <div className="prop-group-title" style={{marginTop:8}}>Rotation (rad)</div>
            {['rx','ry','rz'].map((axis) => (
              <div className="prop-field" key={axis}>
                <label className="prop-label">{axis.toUpperCase()}</label>
                <input className="prop-input" type="number" step="0.01" value={d[axis] || 0} onChange={(e) => update(axis, parseFloat(e.target.value))} />
              </div>
            ))}
            <div className="prop-field">
              <label className="prop-label">Dauer (s)</label>
              <input className="prop-input" type="number" step="0.1" value={d.duration} onChange={(e) => update('duration', parseFloat(e.target.value))} />
            </div>
          </div>
        )}

        {/* Gripper */}
        {node.type === 'gripper' && (
          <div className="prop-group">
            <div className="prop-group-title">Greifer</div>
            <div className="prop-field">
              <label className="prop-label">Öffnung: {Math.round((d.opening || 0) * 100)}%</label>
              <input className="prop-input" type="range" min="0" max="1" step="0.01" value={d.opening || 0} onChange={(e) => update('opening', parseFloat(e.target.value))} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Dauer (s)</label>
              <input className="prop-input" type="number" step="0.1" value={d.duration} onChange={(e) => update('duration', parseFloat(e.target.value))} />
            </div>
          </div>
        )}

        {/* Wait */}
        {node.type === 'wait' && (
          <div className="prop-group">
            <div className="prop-group-title">Wartezeit</div>
            <div className="prop-field">
              <label className="prop-label">Dauer (s)</label>
              <input className="prop-input" type="number" step="0.1" value={d.duration} onChange={(e) => update('duration', parseFloat(e.target.value))} />
            </div>
          </div>
        )}

        {/* Loop */}
        {node.type === 'loop' && (
          <div className="prop-group">
            <div className="prop-group-title">Schleife</div>
            <div className="prop-field">
              <label className="prop-label">Iterationen</label>
              <input className="prop-input" type="number" step="1" min="1" value={d.iterations} onChange={(e) => update('iterations', parseInt(e.target.value))} />
            </div>
          </div>
        )}

        {/* Condition */}
        {node.type === 'condition' && (
          <div className="prop-group">
            <div className="prop-group-title">Bedingung</div>
            <div className="prop-field">
              <label className="prop-label">Topic</label>
              <input className="prop-input" value={d.topic || ''} onChange={(e) => update('topic', e.target.value)} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Operator</label>
              <select className="prop-input" value={d.operator || '>'} onChange={(e) => update('operator', e.target.value)} style={{cursor:'pointer'}}>
                {['>', '<', '>=', '<=', '==', '!='].map(op => <option key={op}>{op}</option>)}
              </select>
            </div>
            <div className="prop-field">
              <label className="prop-label">Wert</label>
              <input className="prop-input" value={d.value || ''} onChange={(e) => update('value', e.target.value)} />
            </div>
          </div>
        )}

        {/* Publish */}
        {node.type === 'publish' && (
          <div className="prop-group">
            <div className="prop-group-title">Publisher</div>
            <div className="prop-field">
              <label className="prop-label">Topic</label>
              <input className="prop-input" value={d.topic || ''} onChange={(e) => update('topic', e.target.value)} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Payload</label>
              <input className="prop-input" value={d.payload || ''} onChange={(e) => update('payload', e.target.value)} />
            </div>
          </div>
        )}

        {/* Subscribe */}
        {node.type === 'subscribe' && (
          <div className="prop-group">
            <div className="prop-group-title">Subscriber</div>
            <div className="prop-field">
              <label className="prop-label">Topic</label>
              <input className="prop-input" value={d.topic || ''} onChange={(e) => update('topic', e.target.value)} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Timeout (s)</label>
              <input className="prop-input" type="number" step="0.5" value={d.timeout || 10} onChange={(e) => update('timeout', parseFloat(e.target.value))} />
            </div>
          </div>
        )}

        {/* Action */}
        {node.type === 'action' && (
          <div className="prop-group">
            <div className="prop-group-title">Action Client</div>
            <div className="prop-field">
              <label className="prop-label">Action Name</label>
              <input className="prop-input" value={d.action_name || ''} onChange={(e) => update('action_name', e.target.value)} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Goal (JSON)</label>
              <textarea className="prop-input" rows={4} style={{resize:'vertical',lineHeight:1.4}} value={d.goal || '{}'} onChange={(e) => update('goal', e.target.value)} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
