#!/usr/bin/env bash
echo "=== 🦾 Panda Simulation (RViz2 + State Publisher) ==="

source /opt/ros/jazzy/setup.bash

# Manuell AMENT_PREFIX_PATH und PYTHONPATH setzen wie in _run_executor.sh
export AMENT_PREFIX_PATH="/home/yves/iRobotArm/ros2_ws/install/scenario_executor:$AMENT_PREFIX_PATH"
export PYTHONPATH="/home/yves/iRobotArm/ros2_ws/install/scenario_executor/lib/python3.12/site-packages:$PYTHONPATH"

source /home/yves/iRobotArm/ros2_ws/install/setup.bash

ros2 launch scenario_executor panda_simulation.launch.py
