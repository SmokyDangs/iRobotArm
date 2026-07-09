import { useState, useRef, useCallback } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { pandaIK, isReachable } from '../utils/pandaIK';

// ─── Joint-Mesh ───────────────────────────────────────────────────────────────

function JointMesh({ position, rotation, args, type, jointIndex, hoveredJoint, setHoveredJoint, selectedJointIndex, setSelectedJointIndex }) {
  const isSelected = selectedJointIndex === jointIndex;
  const isHovered = hoveredJoint === jointIndex;

  // Realistische Panda-Materialfarben (Weiß, Dunkelgrau, Orange)
  let color = '#f8fafc'; // Standard Weiß
  let roughness = 0.4;
  let metalness = 0.1;

  if (type === 'dark-grey') {
    color = '#334155'; // Anthrazit / Dunkelgrau
    roughness = 0.5;
    metalness = 0.6;
  } else if (type === 'metallic') {
    color = '#94a3b8'; // Silber / Metallisch
    roughness = 0.2;
    metalness = 0.9;
  } else if (type === 'accent-blue') {
    color = '#3b82f6'; // Blaues Zierteil
    roughness = 0.3;
    metalness = 0.5;
  }

  let emissive = '#000000';
  let emissiveIntensity = 0.0;

  if (isSelected) {
    color = '#f59e0b';
    emissive = '#f59e0b';
    emissiveIntensity = 0.6;
  } else if (isHovered) {
    color = '#38bdf8';
    emissive = '#38bdf8';
    emissiveIntensity = 0.4;
  }

  const handlePointerOver = (e) => {
    e.stopPropagation();
    setHoveredJoint(jointIndex);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    e.stopPropagation();
    setHoveredJoint((prev) => (prev === jointIndex ? null : prev));
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e) => {
    e.stopPropagation();
    setSelectedJointIndex(isSelected ? null : jointIndex);
  };

  return (
    <mesh
      position={position}
      rotation={rotation}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {type === 'box' ? (
        <boxGeometry args={args} />
      ) : (
        <cylinderGeometry args={args} />
      )}
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

// ─── Robot Panda ──────────────────────────────────────────────────────────────

function RobotPanda({ hoveredJoint, setHoveredJoint, selectedJointIndex, setSelectedJointIndex }) {
  const jointStates = useStore((s) => s.jointStates);
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const nodes = useStore((s) => s.nodes);
  const execStatus = useStore((s) => s.execStatus);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const isMoveJ = selectedNode?.type === 'move_j';
  const isGripperNode = selectedNode?.type === 'gripper';
  const isRunning = execStatus === 'running';

  // Kinematik-Werte (Sollwerte bei Edit, Live-Werte bei Run)
  const displayJoints = (!isRunning && isMoveJ && selectedNode.data.positions)
    ? selectedNode.data.positions
    : jointStates;

  const q = [...displayJoints, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 9);

  if (isGripperNode && selectedNode.data.opening !== undefined && !isRunning) {
    q[7] = selectedNode.data.opening * 0.04;
    q[8] = selectedNode.data.opening * 0.04;
  }

  const isGripperSelected = selectedJointIndex === 'gripper';
  const isGripperHovered = hoveredJoint === 'gripper';

  let fingerColor = '#cbd5e1'; // Hellgrau
  let fingerEmissive = '#000000';
  let fingerEmissiveInt = 0.0;

  if (isGripperSelected) {
    fingerColor = '#f59e0b';
    fingerEmissive = '#f59e0b';
    fingerEmissiveInt = 0.6;
  } else if (isGripperHovered) {
    fingerColor = '#fbbf24';
    fingerEmissive = '#fbbf24';
    fingerEmissiveInt = 0.4;
  }

  const handleGripperOver = (e) => {
    e.stopPropagation();
    setHoveredJoint('gripper');
    document.body.style.cursor = 'pointer';
  };

  const handleGripperOut = (e) => {
    e.stopPropagation();
    setHoveredJoint((prev) => (prev === 'gripper' ? null : prev));
    document.body.style.cursor = 'auto';
  };

  const handleGripperClick = (e) => {
    e.stopPropagation();
    setSelectedJointIndex(isGripperSelected ? null : 'gripper');
  };

  return (
    // Transformiere ROS Z-Up zu Three.js Y-Up
    <group rotation={[-Math.PI / 2, 0, 0]}>
      
      {/* BASE (Panda Link 0) */}
      <group position={[0, 0, 0]}>
        {/* Sockel / Base */}
        <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.06, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>
        
        {/* JOINT 1 (Z-Rotation) */}
        <group rotation={[0, 0, q[0]]}>
          {/* Link 1: Weißer Rumpf */}
          <JointMesh
            position={[0, 0, 0.165]}
            rotation={[Math.PI / 2, 0, 0]}
            args={[0.08, 0.09, 0.21, 32]}
            type="white"
            jointIndex={0}
            hoveredJoint={hoveredJoint}
            setHoveredJoint={setHoveredJoint}
            selectedJointIndex={selectedJointIndex}
            setSelectedJointIndex={setSelectedJointIndex}
          />
          {/* Zierring / Joint Cap */}
          <mesh position={[0, 0, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.075, 0.008, 8, 32]} />
            <meshBasicMaterial color={selectedJointIndex === 0 ? '#ef4444' : hoveredJoint === 0 ? '#38bdf8' : '#334155'} />
          </mesh>

          {/* JOINT 2 (Y-Rotation, d1 = 0.333 m) */}
          <group position={[0, 0, 0.333]} rotation={[0, q[1], 0]}>
            {/* Link 2: Abgewinkelter weißer Arm */}
            <JointMesh
              position={[0, 0, 0.15]}
              rotation={[0, 0, 0]}
              args={[0.07, 0.07, 0.3]}
              type="white"
              jointIndex={1}
              hoveredJoint={hoveredJoint}
              setHoveredJoint={setHoveredJoint}
              selectedJointIndex={selectedJointIndex}
              setSelectedJointIndex={setSelectedJointIndex}
            />
            {/* Metall-Gelenkkappe */}
            <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.08, 32]} />
              <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
            </mesh>

            {/* JOINT 3 (Z-Rotation, d3 = 0.316 m relative to J2) */}
            <group position={[0, 0, 0.316]} rotation={[0, 0, q[2]]}>
              {/* Link 3: Runder Rumpfabschnitt */}
              <JointMesh
                position={[0, 0, 0.16]}
                rotation={[Math.PI / 2, 0, 0]}
                args={[0.06, 0.07, 0.26, 32]}
                type="white"
                jointIndex={2}
                hoveredJoint={hoveredJoint}
                setHoveredJoint={setHoveredJoint}
                selectedJointIndex={selectedJointIndex}
                setSelectedJointIndex={setSelectedJointIndex}
              />
              <mesh position={[0, 0, 0.29]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.065, 0.007, 8, 32]} />
                <meshBasicMaterial color={selectedJointIndex === 2 ? '#ef4444' : hoveredJoint === 2 ? '#38bdf8' : '#334155'} />
              </mesh>

              {/* JOINT 4 (Y-Rotation, d4 = 0.384 m relative to J3) */}
              <group position={[0, 0, 0.384]} rotation={[0, q[3], 0]}>
                {/* Link 4: Unterarm-Winkel */}
                <JointMesh
                  position={[0, 0, 0.18]}
                  rotation={[0, 0, 0]}
                  args={[0.06, 0.06, 0.28]}
                  type="white"
                  jointIndex={3}
                  hoveredJoint={hoveredJoint}
                  setHoveredJoint={setHoveredJoint}
                  selectedJointIndex={selectedJointIndex}
                  setSelectedJointIndex={setSelectedJointIndex}
                />
                <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <cylinderGeometry args={[0.065, 0.065, 0.07, 32]} />
                  <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
                </mesh>

                {/* JOINT 5 (Z-Rotation, d5 = 0.384 m relative to J4) */}
                <group position={[0, 0, 0.384]} rotation={[0, 0, q[4]]}>
                  {/* Link 5: Zylindrisches Gelenk */}
                  <JointMesh
                    position={[0, 0, 0.135]}
                    rotation={[Math.PI / 2, 0, 0]}
                    args={[0.05, 0.055, 0.22, 32]}
                    type="white"
                    jointIndex={4}
                    hoveredJoint={hoveredJoint}
                    setHoveredJoint={setHoveredJoint}
                    selectedJointIndex={selectedJointIndex}
                    setSelectedJointIndex={setSelectedJointIndex}
                  />
                  <mesh position={[0, 0, 0.245]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.052, 0.005, 8, 32]} />
                    <meshBasicMaterial color={selectedJointIndex === 4 ? '#ef4444' : hoveredJoint === 4 ? '#38bdf8' : '#334155'} />
                  </mesh>

                  {/* JOINT 6 (Y-Rotation, d6 = 0.27 m relative to J5) */}
                  <group position={[0, 0, 0.27]} rotation={[0, q[5], 0]}>
                    {/* Link 6: Handgelenkgelenk */}
                    <JointMesh
                      position={[0, 0, 0.1]}
                      rotation={[0, 0, 0]}
                      args={[0.045, 0.045, 0.15]}
                      type="white"
                      jointIndex={5}
                      hoveredJoint={hoveredJoint}
                      setHoveredJoint={setHoveredJoint}
                      selectedJointIndex={selectedJointIndex}
                      setSelectedJointIndex={setSelectedJointIndex}
                    />
                    <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                      <cylinderGeometry args={[0.048, 0.048, 0.06, 32]} />
                      <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
                    </mesh>

                    {/* JOINT 7 (Z-Rotation, d7 = 0.088 m relative to J6) */}
                    <group position={[0, 0, 0.088]} rotation={[0, 0, q[6]]}>
                      
                      {/* HAND / GEHÄUSE (Panda Flange + Gripper Body) */}
                      <JointMesh
                        position={[0, 0, 0.03]}
                        rotation={[0, 0, 0]}
                        args={[0.09, 0.05, 0.06]}
                        type="dark-grey"
                        jointIndex={6}
                        hoveredJoint={hoveredJoint}
                        setHoveredJoint={setHoveredJoint}
                        selectedJointIndex={selectedJointIndex}
                        setSelectedJointIndex={setSelectedJointIndex}
                      />
                      
                      {/* PANDA HAND FINGERS */}
                      {/* URDF link limit ist 0.04 pro Finger */}
                      <group position={[-0.03 - (q[7] || 0.0), 0, 0.06]}>
                        <mesh
                          position={[0, 0, 0.025]}
                          onPointerOver={handleGripperOver}
                          onPointerOut={handleGripperOut}
                          onClick={handleGripperClick}
                        >
                          <boxGeometry args={[0.015, 0.025, 0.05]} />
                          <meshStandardMaterial
                            color={fingerColor}
                            roughness={0.3}
                            metalness={0.2}
                            emissive={fingerEmissive}
                            emissiveIntensity={fingerEmissiveInt}
                          />
                        </mesh>
                      </group>

                      <group position={[0.03 + (q[8] || 0.0), 0, 0.06]}>
                        <mesh
                          position={[0, 0, 0.025]}
                          onPointerOver={handleGripperOver}
                          onPointerOut={handleGripperOut}
                          onClick={handleGripperClick}
                        >
                          <boxGeometry args={[0.015, 0.025, 0.05]} />
                          <meshStandardMaterial
                            color={fingerColor}
                            roughness={0.3}
                            metalness={0.2}
                            emissive={fingerEmissive}
                            emissiveIntensity={fingerEmissiveInt}
                          />
                        </mesh>
                      </group>
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

// ─── Pick-Punkt Marker ────────────────────────────────────────────────────────

function PickMarker({ position, label, color, emissiveColor, reachable }) {
  const markerColor = reachable === false ? '#ef4444' : color;
  const emissive    = reachable === false ? '#ef4444' : emissiveColor;

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Kugel */}
      <mesh>
        <sphereGeometry args={[0.04, 24, 24]} />
        <meshStandardMaterial
          color={markerColor}
          emissive={emissive}
          emissiveIntensity={0.7}
          roughness={0.2}
          metalness={0.4}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* Vertikaler Strich zur Bodenebene */}
      <mesh position={[0, -position.y / 2, 0]}>
        <cylinderGeometry args={[0.006, 0.006, position.y, 8]} />
        <meshStandardMaterial color={markerColor} transparent opacity={0.5} />
      </mesh>
      {/* Kleiner Kreis am Boden */}
      <mesh position={[0, -position.y + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.05, 0.07, 32]} />
        <meshBasicMaterial color={markerColor} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Label */}
      <Html distanceFactor={4} position={[0, 0.08, 0]} center>
        <div style={{
          background: reachable === false ? 'rgba(239,68,68,0.9)' : 'rgba(15,23,42,0.9)',
          border: `1px solid ${markerColor}`,
          borderRadius: '6px',
          padding: '3px 8px',
          color: '#f8fafc',
          fontSize: '11px',
          fontFamily: 'Inter, sans-serif',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          backdropFilter: 'blur(4px)',
        }}>
          {reachable === false ? '⚠️ Nicht erreichbar' : label}
        </div>
      </Html>
    </group>
  );
}

// ─── Unsichtbare Pick-Plane (Raycast-Target) ──────────────────────────────────

function PickPlane({ height, onPick, active }) {
  const { camera, gl } = useThree();

  const handlePointerDown = useCallback((e) => {
    if (!active) return;
    e.stopPropagation();
    const point = e.point;
    onPick({ x: parseFloat(point.x.toFixed(3)), y: height, z: parseFloat(point.z.toFixed(3)) });
  }, [active, height, onPick]);

  return (
    <mesh
      position={[0, height, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onPointerDown={handlePointerDown}
      visible={false}
    >
      <planeGeometry args={[20, 20]} />
      <meshBasicMaterial transparent opacity={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ─── Haupt-Komponente ─────────────────────────────────────────────────────────

export default function RobotVisualizer3D() {
  const show3DView      = useStore((s) => s.show3DView);
  const rosStatus       = useStore((s) => s.rosStatus);
  const selectedJointIndex   = useStore((s) => s.selectedJointIndex);
  const setSelectedJointIndex = useStore((s) => s.setSelectedJointIndex);
  const updateSelectedNodeJoint = useStore((s) => s.updateSelectedNodeJoint);
  const selectedNodeId  = useStore((s) => s.selectedNodeId);
  const nodes           = useStore((s) => s.nodes);

  // IK Pick-Modus
  const ikPickMode      = useStore((s) => s.ikPickMode);
  const setIkPickMode   = useStore((s) => s.setIkPickMode);
  const pickedPoints    = useStore((s) => s.pickedPoints);
  const addPickedPoint  = useStore((s) => s.addPickedPoint);
  const clearPickedPoints = useStore((s) => s.clearPickedPoints);
  const pickHeight      = useStore((s) => s.pickHeight);
  const setPickHeight   = useStore((s) => s.setPickHeight);
  const addPathNodes    = useStore((s) => s.addPathNodes);

  const [hoveredJoint, setHoveredJoint] = useState(null);
  const [ikStatus, setIkStatus]         = useState(null); // null | 'success' | 'error'
  const orbitRef = useRef(null);

  if (!show3DView) return null;

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const isMoveJ      = selectedNode?.type === 'move_j';
  const isGripperNode = selectedNode?.type === 'gripper';

  const jointDescriptions = [
    { name: 'Gelenk 1 (Basis)', type: 'Rotation um die Z-Achse (Basis-Rotation)', min: -2.897, max: 2.897 },
    { name: 'Gelenk 2 (Schulter)', type: 'Rotation um die Y-Achse (Vor/Zurück)', min: -1.763, max: 1.763 },
    { name: 'Gelenk 3 (Ellbogen-Rotation)', type: 'Rotation um die Z-Achse (Torsion)', min: -2.897, max: 2.897 },
    { name: 'Gelenk 4 (Ellbogen)', type: 'Rotation um die Y-Achse (Winkel)', min: -3.072, max: -0.07 },
    { name: 'Gelenk 5 (Handgelenk-Torsion)', type: 'Rotation um die Z-Achse', min: -2.897, max: 2.897 },
    { name: 'Gelenk 6 (Handgelenk-Winkel)', type: 'Rotation um die Y-Achse', min: -0.017, max: 3.752 },
    { name: 'Gelenk 7 (Greifer-Torsion)', type: 'Rotation um die Z-Achse', min: -2.897, max: 2.897 },
  ];

  const isGripperSelected = selectedJointIndex === 'gripper';

  const currentJointVal = selectedJointIndex !== null
    ? (isGripperSelected
        ? (isGripperNode && selectedNode.data.opening !== undefined
            ? selectedNode.data.opening
            : useStore.getState().jointStates[7] / 0.04 || 0)
        : (isMoveJ && selectedNode.data.positions
            ? selectedNode.data.positions[selectedJointIndex] || 0
            : useStore.getState().jointStates[selectedJointIndex] || 0))
    : 0;

  const handleSliderChange = (e) => {
    const val = parseFloat(e.target.value);
    if (selectedJointIndex !== null) {
      updateSelectedNodeJoint(selectedJointIndex, val);
    }
  };

  const radToDeg = (rad) => Math.round(rad * (180 / Math.PI));

  // ── Pick-Modus Handler ─────────────────────────────────────────────────────

  const handlePickModeToggle = () => {
    if (ikPickMode) {
      setIkPickMode(false);
      clearPickedPoints();
      setIkStatus(null);
    } else {
      setIkPickMode(true);
      setIkStatus(null);
    }
  };

  const handlePick = useCallback((pt) => {
    const currentPts = useStore.getState().pickedPoints;

    if (currentPts.length >= 2) return; // Sollte nicht passieren

    addPickedPoint(pt);
    const nextPts = [...currentPts, pt];

    if (nextPts.length === 2) {
      // Beide Punkte gesetzt → IK berechnen
      const [a, b] = nextPts;

      // Three.js Y ist hoch, Panda-IK erwartet (x, y=Höhe, z)
      const qA = pandaIK(a.x, a.y, a.z);
      const qB = pandaIK(b.x, b.y, b.z);

      if (!qA || !qB) {
        setIkStatus('error');
        // Nach 2 Sekunden zurücksetzen
        setTimeout(() => {
          clearPickedPoints();
          setIkStatus(null);
        }, 2500);
        return;
      }

      // Nodes erzeugen
      addPathNodes(qA, qB);
      setIkStatus('success');

      // Nach kurzer Anzeige zurück in den normalen Modus
      setTimeout(() => {
        setIkPickMode(false);
        clearPickedPoints();
        setIkStatus(null);
      }, 1800);
    }
  }, [addPickedPoint, clearPickedPoints, addPathNodes, setIkPickMode]);

  // Schritt-Text
  const pickStepText = ikPickMode
    ? (ikStatus === 'success'
        ? '✅ Nodes erstellt!'
        : ikStatus === 'error'
          ? '❌ IK nicht lösbar – Punkt außerhalb Reichweite'
          : pickedPoints.length === 0
            ? '① Klicke Punkt A in die 3D-Szene'
            : '② Klicke Punkt B in die 3D-Szene')
    : null;

  // Vorschaulinie zwischen A und B
  const linePoints = pickedPoints.length === 2
    ? [
        [pickedPoints[0].x, pickedPoints[0].y, pickedPoints[0].z],
        [pickedPoints[1].x, pickedPoints[1].y, pickedPoints[1].z],
      ]
    : null;

  return (
    <div className="visualizer-3d-container">
      <div className="visualizer-3d-header">
        <div className="visualizer-3d-title">
          <span>🦾 Live 3D Panda Arm</span>
          <span className={`status-badge ${rosStatus === 'connected' ? 'connected' : ''}`}>
            {rosStatus === 'connected' ? 'Live ROS2' : 'Simulation'}
          </span>
        </div>

        {/* IK Pick-Modus Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {ikPickMode && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                Höhe (m):
              </label>
              <input
                type="range"
                min="0"
                max="0.8"
                step="0.05"
                value={pickHeight}
                onChange={(e) => setPickHeight(parseFloat(e.target.value))}
                style={{ width: '70px', accentColor: '#f59e0b' }}
                title={`Pick-Ebene: ${pickHeight.toFixed(2)} m`}
              />
              <span style={{ fontSize: '10px', color: '#f59e0b', fontWeight: 600, minWidth: '30px' }}>
                {pickHeight.toFixed(2)}m
              </span>
            </div>
          )}
          <button
            id="ik-pick-mode-btn"
            onClick={handlePickModeToggle}
            style={{
              padding: '5px 12px',
              borderRadius: '8px',
              border: `1px solid ${ikPickMode ? '#f59e0b' : 'rgba(148,163,184,0.2)'}`,
              background: ikPickMode
                ? 'rgba(245,158,11,0.15)'
                : 'rgba(15,23,42,0.6)',
              color: ikPickMode ? '#f59e0b' : 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{ikPickMode ? '✕ Abbrechen' : '🎯 Punkte setzen'}</span>
          </button>
        </div>
      </div>

      {/* Pick-Status-Banner */}
      {ikPickMode && pickStepText && (
        <div style={{
          padding: '7px 14px',
          background: ikStatus === 'error'
            ? 'rgba(239,68,68,0.12)'
            : ikStatus === 'success'
              ? 'rgba(34,197,94,0.12)'
              : 'rgba(245,158,11,0.1)',
          borderBottom: `1px solid ${ikStatus === 'error' ? 'rgba(239,68,68,0.3)' : ikStatus === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.2)'}`,
          color: ikStatus === 'error' ? '#f87171' : ikStatus === 'success' ? '#4ade80' : '#fbbf24',
          fontSize: '12px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          {/* Punkt-Indikator */}
          <span style={{ display: 'flex', gap: '5px' }}>
            <span style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: pickedPoints.length >= 1 ? '#f59e0b' : 'rgba(245,158,11,0.3)',
              display: 'inline-block', border: '1px solid #f59e0b',
            }} />
            <span style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: pickedPoints.length >= 2 ? '#22c55e' : 'rgba(34,197,94,0.3)',
              display: 'inline-block', border: '1px solid #22c55e',
            }} />
          </span>
          {pickStepText}
        </div>
      )}

      <div className="visualizer-3d-canvas" style={{ cursor: ikPickMode ? 'crosshair' : 'auto' }}>
        <Canvas camera={{ position: [1.3, 1.3, 1.6], fov: 45 }}>
          <color attach="background" args={['#0f172a']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 10, 5]} intensity={1.5} />
          <directionalLight position={[-5, 5, -5]} intensity={0.6} />
          <pointLight position={[0, 2, 0]} intensity={1.2} color="#60a5fa" />
          
          <RobotPanda
            hoveredJoint={hoveredJoint}
            setHoveredJoint={setHoveredJoint}
            selectedJointIndex={selectedJointIndex}
            setSelectedJointIndex={setSelectedJointIndex}
          />

          {/* Pick-Ebene (unsichtbar, nur für Raycast) */}
          <PickPlane height={pickHeight} onPick={handlePick} active={ikPickMode && pickedPoints.length < 2 && !ikStatus} />

          {/* Punkt A Marker */}
          {pickedPoints[0] && (
            <PickMarker
              position={pickedPoints[0]}
              label={`A  (${pickedPoints[0].x}, ${pickedPoints[0].y.toFixed(2)}, ${pickedPoints[0].z})`}
              color="#f59e0b"
              emissiveColor="#f59e0b"
              reachable={isReachable(pickedPoints[0].x, pickedPoints[0].y, pickedPoints[0].z)}
            />
          )}

          {/* Punkt B Marker */}
          {pickedPoints[1] && (
            <PickMarker
              position={pickedPoints[1]}
              label={`B  (${pickedPoints[1].x}, ${pickedPoints[1].y.toFixed(2)}, ${pickedPoints[1].z})`}
              color="#22c55e"
              emissiveColor="#22c55e"
              reachable={isReachable(pickedPoints[1].x, pickedPoints[1].y, pickedPoints[1].z)}
            />
          )}

          {/* Vorschau-Linie A → B */}
          {linePoints && (
            <Line
              points={linePoints}
              color="#a78bfa"
              lineWidth={2}
              dashed
              dashSize={0.05}
              gapSize={0.03}
            />
          )}

          <Grid
            renderOrder={-1}
            position={[0, -0.01, 0]}
            args={[10.5, 10.5]}
            cellSize={0.2}
            cellThickness={0.5}
            cellColor="#1e293b"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#334155"
            fadeDistance={10}
            infiniteGrid
          />

          {/* Pick-Höhen-Ebene (sichtbares Netz) */}
          {ikPickMode && (
            <mesh position={[0, pickHeight, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2, 2, 10, 10]} />
              <meshBasicMaterial
                color="#f59e0b"
                transparent
                opacity={0.07}
                wireframe
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          <OrbitControls
            ref={orbitRef}
            makeDefault
            enabled={!ikPickMode}
            minDistance={0.5}
            maxDistance={5.0}
            target={[0, 0.5, 0]}
          />
        </Canvas>

        {!ikPickMode && (
          <div className="visualizer-instruction-box">
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              TIPP: Klicke auf Gelenke/Greifer im Modell zum Programmieren &amp; Filtern. | 🎯 „Punkte setzen" für automatische IK-Nodes
            </span>
          </div>
        )}
      </div>

      {/* Gelenk-Panel (nur außerhalb des Pick-Modus) */}
      {selectedJointIndex !== null && !ikPickMode && (
        <div className="visualizer-joint-panel">
          {isGripperSelected ? (
            <>
              <div className="joint-panel-header">
                <div>
                  <div className="joint-panel-name" style={{ color: 'var(--accent-orange)' }}>✊ Greifer (Panda Hand)</div>
                  <div className="joint-panel-type">Lineare Fingeröffnung (0% bis 100%)</div>
                </div>
                <button className="joint-panel-close" onClick={() => setSelectedJointIndex(null)}>×</button>
              </div>
              <div className="joint-panel-body">
                <div className="joint-value-row">
                  <span className="joint-val" style={{ color: 'var(--accent-orange)' }}>
                    {Math.round(currentJointVal * 100)} %
                  </span>
                  <span className="joint-val-deg">({(currentJointVal * 0.08).toFixed(3)} m Hub)</span>
                </div>

                {isGripperNode ? (
                  <div className="joint-slider-group">
                    <input
                      type="range"
                      className="joint-slider"
                      min="0"
                      max="1"
                      step="0.01"
                      value={currentJointVal}
                      onChange={handleSliderChange}
                    />
                    <div className="joint-slider-limits">
                      <span>Geschlossen (0%)</span>
                      <span>Offen (100%)</span>
                    </div>
                    <div className="joint-editing-badge" style={{ color: 'var(--accent-orange)', background: 'rgba(245,158,11,0.1)' }}>
                      ✏️ Bearbeitet den ausgewählten Greifer-Node ({selectedNodeId})
                    </div>
                  </div>
                ) : (
                  <div className="joint-readonly-note">
                    💡 <b>Greifer-Modus aktiv:</b> Die Node Palette links zeigt nun nur noch Greifer-Aktionen. Ziehe einen Greifer-Node in den Canvas, um die Öffnung interaktiv einzustellen.
                  </div>
                )}
              </div>
            </>
          ) : (
            jointDescriptions[selectedJointIndex] && (
              <>
                <div className="joint-panel-header">
                  <div>
                    <div className="joint-panel-name">{jointDescriptions[selectedJointIndex].name}</div>
                    <div className="joint-panel-type">{jointDescriptions[selectedJointIndex].type}</div>
                  </div>
                  <button className="joint-panel-close" onClick={() => setSelectedJointIndex(null)}>×</button>
                </div>
                <div className="joint-panel-body">
                  <div className="joint-value-row">
                    <span className="joint-val">{currentJointVal.toFixed(3)} rad</span>
                    <span className="joint-val-deg">({radToDeg(currentJointVal)}°)</span>
                  </div>

                  {isMoveJ ? (
                    <div className="joint-slider-group">
                      <input
                        type="range"
                        className="joint-slider"
                        min={jointDescriptions[selectedJointIndex].min}
                        max={jointDescriptions[selectedJointIndex].max}
                        step="0.01"
                        value={currentJointVal}
                        onChange={handleSliderChange}
                      />
                      <div className="joint-slider-limits">
                        <span>Min: {jointDescriptions[selectedJointIndex].min} rad</span>
                        <span>Max: {jointDescriptions[selectedJointIndex].max} rad</span>
                      </div>
                      <div className="joint-editing-badge">
                        ✏️ Bearbeitet den ausgewählten MoveJ-Node ({selectedNodeId})
                      </div>
                    </div>
                  ) : (
                    <div className="joint-readonly-note">
                      💡 Wähle einen <b>Move Joint (MoveJ)</b> Node aus, um diesen Winkel direkt über das 3D-Modell einzustellen.
                    </div>
                  )}
                </div>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}
