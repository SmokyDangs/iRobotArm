#!/usr/bin/env bash
source /opt/ros/jazzy/setup.bash
echo "=== 🌉 rosbridge WebSocket ==="
# Port 9090 freigeben falls belegt
PID=$(lsof -ti tcp:9090 2>/dev/null)
if [ -n "$PID" ]; then
  echo "⚠️  Port 9090 belegt (PID $PID) – wird beendet..."
  kill "$PID" && sleep 1
fi
ros2 launch rosbridge_server rosbridge_websocket_launch.xml port:=9090
echo "rosbridge beendet. Drücke Enter."
read
