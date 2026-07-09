import { useEffect, useRef, useCallback } from 'react';
import { Ros, Topic } from 'roslib';
import { useStore } from '../store/useStore';

const ROS_URL = 'ws://localhost:9090';

export function useRosBridge() {
  const rosRef = useRef(null);
  const scenarioPubRef = useRef(null);
  const stopPubRef = useRef(null);

  const setRosStatus = useStore((s) => s.setRosStatus);
  const setExecStatus = useStore((s) => s.setExecStatus);
  const rosStatus = useStore((s) => s.rosStatus);

  const connect = useCallback(() => {
    if (rosRef.current) {
      try { rosRef.current.close(); } catch {}
    }

    const ros = new Ros({ url: ROS_URL });
    rosRef.current = ros;

    ros.on('connection', () => {
      setRosStatus('connected');

      scenarioPubRef.current = new Topic({
        ros,
        name: '/irobotarm/scenario/run',
        messageType: 'std_msgs/String',
      });

      stopPubRef.current = new Topic({
        ros,
        name: '/irobotarm/scenario/stop',
        messageType: 'std_msgs/Bool',
      });

      const statusSub = new Topic({
        ros,
        name: '/irobotarm/scenario/status',
        messageType: 'std_msgs/String',
      });
      statusSub.subscribe((msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.state === 'RUNNING') setExecStatus('running', 'Szenario läuft...');
          else if (data.state === 'DONE') setExecStatus('done', 'Fertig ✓');
          else if (data.state === 'STOPPED') setExecStatus('idle', 'Gestoppt');
          else if (data.state === 'ERROR') setExecStatus('error', data.node?.message || 'Fehler');
          else if (data.state === 'NODE_RUNNING')
            setExecStatus('running', `Node: ${data.node?.type} (${data.node?.id})`);
        } catch {}
      });

      // Joint States abonnieren für die 3D Visualisierung
      const jointSub = new Topic({
        ros,
        name: '/joint_states',
        messageType: 'sensor_msgs/JointState',
      });
      jointSub.subscribe((msg) => {
        if (msg.position && msg.position.length >= 7) {
          useStore.getState().setJointStates(msg.position);
        }
      });
    });

    ros.on('error', () => setRosStatus('error'));
    ros.on('close', () => setRosStatus('disconnected'));
  }, [setRosStatus, setExecStatus]);

  useEffect(() => {
    connect();
    return () => {
      try { rosRef.current?.close(); } catch {}
    };
  }, [connect]);

  const runScenario = useCallback((scenarioJson) => {
    if (!scenarioPubRef.current) return false;
    scenarioPubRef.current.publish({ data: scenarioJson });
    return true;
  }, []);

  const stopScenario = useCallback(() => {
    if (!stopPubRef.current) return;
    stopPubRef.current.publish({ data: true });
  }, []);

  return { rosStatus, connect, runScenario, stopScenario };
}
