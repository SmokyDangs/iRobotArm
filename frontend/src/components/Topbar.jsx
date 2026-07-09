import { useStore } from '../store/useStore';

export default function Topbar({ onRun, onStop, onExport, onImport, onClear, rosBridge }) {
  const scenarioName = useStore((s) => s.scenarioName);
  const setScenarioName = useStore((s) => s.setScenarioName);
  const rosStatus = useStore((s) => s.rosStatus);
  const execStatus = useStore((s) => s.execStatus);
  const execMessage = useStore((s) => s.execMessage);
  const show3DView = useStore((s) => s.show3DView);
  const setShow3DView = useStore((s) => s.setShow3DView);

  const statusLabel = {
    connected: 'ROS2 verbunden',
    disconnected: 'Nicht verbunden',
    error: 'Verbindungsfehler',
  }[rosStatus];

  return (
    <header className="topbar">
      <div className="topbar-logo">
        <div className="logo-icon">🤖</div>
        <span>iRobotArm</span>
      </div>
      <div className="topbar-divider" />

      <input
        className="topbar-scenario-name"
        value={scenarioName}
        onChange={(e) => setScenarioName(e.target.value)}
        placeholder="Szenario-Name..."
        title="Szenario umbenennen"
      />

      <div className="topbar-divider" />

      <div className="topbar-actions">
        {/* ROS Status */}
        <div className={`ros-badge ${rosStatus}`}>
          <div className={`status-dot ${rosStatus === 'connected' ? '' : rosStatus}`} />
          {statusLabel}
        </div>

        {rosStatus !== 'connected' && (
          <button className="btn btn-ghost" onClick={rosBridge.connect} id="btn-ros-connect" title="Verbinden">
            🔌 Verbinden
          </button>
        )}

        <div className="topbar-divider" />

        <button className="btn btn-ghost" onClick={onImport} id="btn-import" title="Szenario laden">
          📂 Laden
        </button>
        <button className="btn btn-ghost" onClick={onExport} id="btn-export" title="Szenario speichern">
          💾 Speichern
        </button>
        <button className="btn btn-ghost" onClick={onClear} id="btn-clear" title="Canvas leeren">
          🗑️ Leeren
        </button>
        <button
          className={`btn btn-ghost ${show3DView ? 'active' : ''}`}
          onClick={() => setShow3DView(!show3DView)}
          title="3D-Ansicht umschalten"
          style={{ borderColor: show3DView ? 'var(--accent-blue)' : 'var(--border-subtle)', background: show3DView ? 'var(--bg-hover)' : 'transparent' }}
        >
          🦾 3D Visualizer
        </button>

        <div className="topbar-divider" />

        {execStatus === 'running' ? (
          <button className="btn btn-danger" onClick={onStop} id="btn-stop">
            ⏹ Stop
          </button>
        ) : (
          <button
            className="btn btn-success"
            onClick={onRun}
            id="btn-run"
            disabled={rosStatus !== 'connected'}
            title={rosStatus !== 'connected' ? 'ROS2 nicht verbunden' : 'Szenario ausführen'}
          >
            ▶ Ausführen
          </button>
        )}
      </div>
    </header>
  );
}
