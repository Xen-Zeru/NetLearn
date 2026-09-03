#!/usr/bin/env bash
# Stops any running NetLearn backend / frontend dev servers.
pkill -f "ts-node-dev.*src/server.ts" 2>/dev/null && echo "backend stopped" || echo "backend was not running"
pkill -f "vite.*--port 5173" 2>/dev/null && echo "frontend stopped" || echo "frontend was not running"
pkill -f "node.*vite.*5173" 2>/dev/null || true
exit 0
