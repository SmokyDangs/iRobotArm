#!/usr/bin/env python3
"""
scenario_executor_node: Führt iRobotArm Szenarien aus.
Empfängt JSON-Szenario via Topic /irobotarm/scenario/run
Publiziert Status via /irobotarm/scenario/status
"""

import json
import time
import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from std_msgs.msg import String, Float64MultiArray, Bool
from sensor_msgs.msg import JointState
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint
from builtin_interfaces.msg import Duration


class ScenarioExecutor(Node):
    def __init__(self):
        super().__init__('scenario_executor')

        # Subscriber: empfängt Szenario als JSON
        self.sub_scenario = self.create_subscription(
            String, '/irobotarm/scenario/run', self.on_scenario, 10)

        # Subscriber: Stop-Signal
        self.sub_stop = self.create_subscription(
            Bool, '/irobotarm/scenario/stop', self.on_stop, 10)

        # Publisher: Status-Feedback
        self.pub_status = self.create_publisher(
            String, '/irobotarm/scenario/status', 10)

        # Publisher: Joint Trajectory
        self.pub_traj = self.create_publisher(
            JointTrajectory, '/joint_trajectory_controller/joint_trajectory', 10)

        # Publisher: Gripper
        self.pub_gripper = self.create_publisher(
            Float64MultiArray, '/gripper_controller/command', 10)

        self._stop_flag = False
        self.get_logger().info('ScenarioExecutor bereit.')

    def on_stop(self, msg):
        if msg.data:
            self._stop_flag = True
            self.publish_status('STOPPED', {})

    def publish_status(self, state: str, node_data: dict):
        msg = String()
        msg.data = json.dumps({'state': state, 'node': node_data})
        self.pub_status.publish(msg)

    def on_scenario(self, msg):
        try:
            scenario = json.loads(msg.data)
        except json.JSONDecodeError as e:
            self.publish_status('ERROR', {'message': str(e)})
            return

        self._stop_flag = False
        self.get_logger().info(f"Starte Szenario: {scenario.get('name', 'unbekannt')}")
        self.publish_status('RUNNING', {'name': scenario.get('name', '')})

        nodes = scenario.get('nodes', [])
        edges = scenario.get('edges', [])

        # Aufbau Ausführungsreihenfolge (topologisch sortiert via edges)
        exec_order = self._topo_sort(nodes, edges)

        for node_id in exec_order:
            if self._stop_flag:
                break
            node = next((n for n in nodes if n['id'] == node_id), None)
            if node:
                self.execute_node(node)

        if not self._stop_flag:
            self.publish_status('DONE', {})

    def _topo_sort(self, nodes, edges):
        """Einfache topologische Sortierung."""
        adj = {n['id']: [] for n in nodes}
        in_degree = {n['id']: 0 for n in nodes}
        for e in edges:
            src = e.get('source')
            tgt = e.get('target')
            if src in adj and tgt in adj:
                adj[src].append(tgt)
                in_degree[tgt] += 1

        queue = [nid for nid, deg in in_degree.items() if deg == 0]
        result = []
        while queue:
            cur = queue.pop(0)
            result.append(cur)
            for nxt in adj[cur]:
                in_degree[nxt] -= 1
                if in_degree[nxt] == 0:
                    queue.append(nxt)
        return result

    def execute_node(self, node: dict):
        ntype = node.get('type', '')
        data = node.get('data', {})
        self.publish_status('NODE_RUNNING', {'id': node['id'], 'type': ntype})
        self.get_logger().info(f'  → Node: {ntype} | {data}')

        if ntype == 'move_j':
            self._exec_move_j(data)
        elif ntype == 'move_l':
            self._exec_move_l(data)
        elif ntype == 'gripper':
            self._exec_gripper(data)
        elif ntype == 'wait':
            self._exec_wait(data)
        elif ntype == 'publish':
            self._exec_publish(data)
        else:
            self.get_logger().warn(f'Unbekannter Node-Typ: {ntype}')

        self.publish_status('NODE_DONE', {'id': node['id'], 'type': ntype})

    def _exec_move_j(self, data: dict):
        """Joint-Space Bewegung."""
        positions = data.get('positions', [0.0] * 6)
        joint_names = data.get('joint_names',
            ['joint1', 'joint2', 'joint3', 'joint4', 'joint5', 'joint6'])
        duration_sec = data.get('duration', 2.0)

        traj = JointTrajectory()
        traj.joint_names = joint_names
        point = JointTrajectoryPoint()
        point.positions = [float(p) for p in positions]
        point.time_from_start = Duration(sec=int(duration_sec),
                                          nanosec=int((duration_sec % 1) * 1e9))
        traj.points = [point]
        self.pub_traj.publish(traj)
        time.sleep(duration_sec + 0.1)

    def _exec_move_l(self, data: dict):
        """Kartesische Bewegung – vereinfacht als MoveJ-Fallback."""
        self.get_logger().warn('MoveL: Benötigt MoveIt2 – führe als MoveJ aus.')
        self._exec_move_j(data)

    def _exec_gripper(self, data: dict):
        opening = data.get('opening', 0.0)  # 0.0 = geschlossen, 1.0 = offen
        msg = Float64MultiArray()
        msg.data = [float(opening)]
        self.pub_gripper.publish(msg)
        time.sleep(data.get('duration', 1.0))

    def _exec_wait(self, data: dict):
        duration = data.get('duration', 1.0)
        time.sleep(float(duration))

    def _exec_publish(self, data: dict):
        topic = data.get('topic', '/test')
        payload = data.get('payload', '')
        pub = self.create_publisher(String, topic, 10)
        msg = String()
        msg.data = str(payload)
        pub.publish(msg)


def main(args=None):
    rclpy.init(args=args)
    node = ScenarioExecutor()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
