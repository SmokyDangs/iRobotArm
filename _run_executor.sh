#!/usr/bin/env bash
echo "=== ⚙️  scenario_executor ==="

source /opt/ros/jazzy/setup.bash

EXECUTOR="/home/yves/iRobotArm/ros2_ws/install/scenario_executor/lib/scenario_executor/executor"

if [ ! -f "$EXECUTOR" ]; then
  echo "❌ Executor nicht gefunden: $EXECUTOR"
  echo "   Bitte zuerst: cd ~/iRobotArm/ros2_ws && colcon build"
  read
  exit 1
fi

# AMENT_PREFIX_PATH manuell ergänzen
export AMENT_PREFIX_PATH="/home/yves/iRobotArm/ros2_ws/install/scenario_executor:$AMENT_PREFIX_PATH"
export PYTHONPATH="/home/yves/iRobotArm/ros2_ws/install/scenario_executor/lib/python3.12/site-packages:$PYTHONPATH"

python3 "$EXECUTOR"

echo "Executor beendet. Drücke Enter."
read
