#!/usr/bin/env bash
# Runs the API and the web server. If either stops, stop the other and exit so Docker restarts the container.
# Migrations are deliberately NOT run here.
set -u
APP_DIR="${APP_DIR:-/app}"

(cd "$APP_DIR/backend" && exec node dist/src/server.js) &
api=$!
(cd "$APP_DIR/web/frontend" && exec env PORT="${FRONTEND_PORT:-3000}" HOSTNAME=0.0.0.0 node server.js) &
web=$!

stopping=0
stop() { stopping=1; kill -TERM "$api" "$web" 2>/dev/null; }
trap stop TERM INT

wait -n "$api" "$web"
status=$?
kill -TERM "$api" "$web" 2>/dev/null
wait "$api" "$web" 2>/dev/null
[ "$stopping" = 1 ] && exit 0
[ "$status" = 0 ] && status=1
exit "$status"
