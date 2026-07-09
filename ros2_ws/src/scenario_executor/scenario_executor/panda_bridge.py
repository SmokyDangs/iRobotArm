#!/usr/bin/env python3
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
from trajectory_msgs.msg import JointTrajectory
from std_msgs.msg import Float64MultiArray
import time

class PandaBridge(Node):
    def __init__(self):
        super().__init__('panda_bridge')
        self.pub_joints = self.create_publisher(JointState, '/joint_states', 10)
        self.sub_traj = self.create_subscription(
            JointTrajectory, '/joint_trajectory_controller/joint_trajectory', self.on_trajectory, 10)
        self.sub_gripper = self.create_subscription(
            Float64MultiArray, '/gripper_controller/command', self.on_gripper, 10)

        # 7 Arm joints + 2 finger joints
        self.joint_names = [
            'panda_joint1', 'panda_joint2', 'panda_joint3',
            'panda_joint4', 'panda_joint5', 'panda_joint6',
            'panda_joint7', 'panda_finger_joint1', 'panda_finger_joint2'
        ]
        
        # Initial positions (nice pose)
        self.current_positions = [0.0] * len(self.joint_names)
        self.current_positions[1] = -0.5  # panda_joint2
        self.current_positions[3] = -1.5  # panda_joint4
        self.current_positions[5] = 1.5   # panda_joint6
        
        # Trajectory interpolation variables
        self.target_positions = list(self.current_positions)
        self.start_positions = list(self.current_positions)
        self.start_time = None
        self.duration = 0.0
        
        # Timer for publishing joint states at 50Hz (20ms interval)
        self.timer = self.create_timer(0.02, self.update_and_publish)
        self.get_logger().info("PandaBridge Node initialisiert und bereit.")

    def on_trajectory(self, msg: JointTrajectory):
        if not msg.points:
            return
        point = msg.points[0]
        
        self.start_positions = list(self.current_positions)
        self.start_time = time.time()
        
        # Set duration
        sec = point.time_from_start.sec
        nanosec = point.time_from_start.nanosec
        self.duration = sec + nanosec * 1e-9
        if self.duration <= 0.0:
            self.duration = 2.0
            
        # Map incoming positions to panda joints
        # The scenario executor sends positions for j1..j6
        for idx, val in enumerate(point.positions):
            if idx < 6:
                self.target_positions[idx] = val
        self.get_logger().info(f"Fahre zu Gelenkwerten: {self.target_positions[:6]} (Dauer: {self.duration}s)")
                
    def on_gripper(self, msg: Float64MultiArray):
        if not msg.data:
            return
        opening = msg.data[0] # 0.0 (closed) to 1.0 (open)
        opening = max(0.0, min(1.0, opening))
        
        self.start_positions = list(self.current_positions)
        self.start_time = time.time()
        self.duration = 1.0 # 1s Greiferdauer
        
        # Finger joint limits in URDF: 0.0 to 0.04
        self.target_positions[7] = opening * 0.04
        self.target_positions[8] = opening * 0.04
        self.get_logger().info(f"Bewege Greifer zu: {opening} (prismatic {opening * 0.04})")

    def update_and_publish(self):
        now = time.time()
        if self.start_time is not None:
            elapsed = now - self.start_time
            if elapsed >= self.duration:
                self.current_positions = list(self.target_positions)
                self.start_time = None
            else:
                t = elapsed / self.duration
                for i in range(len(self.joint_names)):
                    self.current_positions[i] = self.start_positions[i] + t * (self.target_positions[i] - self.start_positions[i])
                    
        # Publish JointState
        js = JointState()
        js.header.stamp = self.get_clock().now().to_msg()
        js.name = self.joint_names
        js.position = self.current_positions
        self.pub_joints.publish(js)

def main(args=None):
    rclpy.init(args=args)
    node = PandaBridge()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
