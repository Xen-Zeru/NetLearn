#!/usr/bin/env bash
# Starts the NetLearn backend (API :5000) and frontend (Vite :5173)
# detached from this terminal, logging to /tmp.
set -e
export PATH="$HOME/.local/opt/node/bin:$PATH"
cd "$(dirname "$0")"

nohup npm run dev --prefix backend > /tmp/netlearn-api.log 2>&1 &
echo "Backend starting (PID $!) -> log: /tmp/netlearn-api.log"

nohup npm run dev --prefix frontend > /tmp/netlearn-web.log 2>&1 &
echo "Frontend starting (PID $!) -> log: /tmp/netlearn-web.log"

echo
echo "Web:  http://localhost:5173"
echo "API:  http://localhost:5000/api/health"
