#!/usr/bin/env bash
# Starts all services and the frontend. Ctrl+C stops everything.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs
trap 'trap - INT TERM EXIT; kill 0' INT TERM EXIT
for dir in services/*/; do
  name=$(basename "$dir")
  (cd "$dir" && exec node --env-file=.env src/index.js > "../../logs/$name.log" 2>&1) &
done
(cd frontend && exec npm run dev > ../logs/frontend.log 2>&1) &
echo "Shop: http://localhost:5173   Logs: ./logs   Stop: Ctrl+C"
wait
