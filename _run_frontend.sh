#!/usr/bin/env bash
echo "=== 🖥️  Frontend (Vite) ==="
cd "$(dirname "$0")/frontend" && npm run dev -- --open
echo "Frontend beendet. Drücke Enter."
read
