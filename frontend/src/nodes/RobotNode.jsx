import { Handle, Position, useReactFlow } from '@xyflow/react';
import { NODE_DEFINITIONS } from './nodeDefinitions';

function RobotNode({ id, data, selected, type }) {
  const def = NODE_DEFINITIONS[type] || {};
  const color = def.color || '#3b82f6';

  const renderPreview = () => {
    switch (type) {
      case 'move_j':
        return (
          <>
            <div className="node-field">
              <span className="node-field-label">Positionen</span>
              <span className="node-field-value">[{(data.positions || []).map(p => Number(p).toFixed(2)).join(', ')}]</span>
            </div>
            <div className="node-field">
              <span className="node-field-label">Dauer</span>
              <span className="node-field-value">{data.duration}s</span>
            </div>
          </>
        );
      case 'move_l':
        return (
          <>
            <div className="node-field">
              <span className="node-field-label">Position</span>
              <span className="node-field-value">X:{data.x} Y:{data.y} Z:{data.z}</span>
            </div>
            <div className="node-field">
              <span className="node-field-label">Dauer</span>
              <span className="node-field-value">{data.duration}s</span>
            </div>
          </>
        );
      case 'gripper':
        return (
          <>
            <div className="node-field">
              <span className="node-field-label">Öffnung</span>
              <span className="node-field-value">{Math.round(data.opening * 100)}%</span>
            </div>
          </>
        );
      case 'wait':
        return (
          <div className="node-field">
            <span className="node-field-label">Dauer</span>
            <span className="node-field-value">{data.duration}s</span>
          </div>
        );
      case 'loop':
        return (
          <div className="node-field">
            <span className="node-field-label">Iterationen</span>
            <span className="node-field-value">{data.iterations}×</span>
          </div>
        );
      case 'condition':
        return (
          <div className="node-field">
            <span className="node-field-label">Bedingung</span>
            <span className="node-field-value">{data.topic} {data.operator} {data.value}</span>
          </div>
        );
      case 'publish':
      case 'subscribe':
        return (
          <div className="node-field">
            <span className="node-field-label">Topic</span>
            <span className="node-field-value">{data.topic}</span>
          </div>
        );
      case 'action':
        return (
          <div className="node-field">
            <span className="node-field-label">Action</span>
            <span className="node-field-value">{data.action_name}</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`robot-node ${selected ? 'selected' : ''}`}
      style={{ '--node-color': color }}
    >
      <Handle type="target" position={Position.Top} id="in" />

      <div className="node-header">
        <div className="node-header-icon">{def.icon}</div>
        <span className="node-header-label">{data.label || def.label}</span>
        <span className="node-header-type">{type}</span>
      </div>

      <div className="node-body">
        {renderPreview()}
      </div>

      <Handle type="source" position={Position.Bottom} id="out" />
      {type === 'condition' && (
        <Handle type="source" position={Position.Right} id="else" style={{ top: '50%' }} />
      )}
    </div>
  );
}

// Alle Typen als separate Exports für nodeTypes-Map
export const MoveJNode = (props) => <RobotNode {...props} type="move_j" />;
export const MoveLNode = (props) => <RobotNode {...props} type="move_l" />;
export const GripperNode = (props) => <RobotNode {...props} type="gripper" />;
export const WaitNode = (props) => <RobotNode {...props} type="wait" />;
export const LoopNode = (props) => <RobotNode {...props} type="loop" />;
export const ConditionNode = (props) => <RobotNode {...props} type="condition" />;
export const PublishNode = (props) => <RobotNode {...props} type="publish" />;
export const SubscribeNode = (props) => <RobotNode {...props} type="subscribe" />;
export const ActionNode = (props) => <RobotNode {...props} type="action" />;

export const nodeTypes = {
  move_j: MoveJNode,
  move_l: MoveLNode,
  gripper: GripperNode,
  wait: WaitNode,
  loop: LoopNode,
  condition: ConditionNode,
  publish: PublishNode,
  subscribe: SubscribeNode,
  action: ActionNode,
};
