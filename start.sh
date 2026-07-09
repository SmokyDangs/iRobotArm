#!/usr/bin/env bash
# iRobotArm – Alle Dienste starten

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

chmod +x "$SCRIPT_DIR/_run_frontend.sh" \
         "$SCRIPT_DIR/_run_rosbridge.sh" \
         "$SCRIPT_DIR/_run_executor.sh" \
         "$SCRIPT_DIR/_run_panda_sim.sh"

# Terminal-Emulator erkennen
if command -v gnome-terminal &>/dev/null; then
  open_term() { gnome-terminal -- bash "$1"; }
elif command -v konsole &>/dev/null; then
  open_term() { konsole -e bash "$1"; }
elif command -v xfce4-terminal &>/dev/null; then
  open_term() { xfce4-terminal -e "bash $1"; }
elif command -v xterm &>/dev/null; then
  open_term() { xterm -e "bash $1"; }
else
  echo "❌ Kein Terminal-Emulator gefunden (gnome-terminal / konsole / xfce4-terminal / xterm)."
  exit 1
fi

echo "🤖 iRobotArm wird gestartet..."

open_term "$SCRIPT_DIR/_run_rosbridge.sh" &
sleep 1

open_term "$SCRIPT_DIR/_run_executor.sh" &
sleep 0.5

open_term "$SCRIPT_DIR/_run_panda_sim.sh" &
sleep 0.5

open_term "$SCRIPT_DIR/_run_frontend.sh" &

echo "✅ Alle Dienste gestartet."
echo "   🖥️  Frontend:  http://localhost:5173"
echo "   🌉 rosbridge: ws://localhost:9090"
echo "   🦾 Panda Sim:  RViz2 wird geöffnet"
