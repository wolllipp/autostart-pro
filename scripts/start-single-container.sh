#!/usr/bin/env bash
set -euo pipefail

database_pid=
api_pid=

shutdown() {
    trap '' TERM INT
    if [[ -n "$api_pid" ]]; then
        kill -TERM "$api_pid" 2>/dev/null || true
        wait "$api_pid" || true
    fi
    if [[ -n "$database_pid" ]]; then
        kill -INT "$database_pid" 2>/dev/null || true
        wait "$database_pid" || true
    fi
}

trap shutdown EXIT
trap 'exit 0' TERM INT

# The temporary server used by initdb listens only on a Unix socket.
docker-entrypoint.sh postgres -c listen_addresses=127.0.0.1 &
database_pid=$!

until pg_isready -q -h 127.0.0.1; do
    if ! kill -0 "$database_pid" 2>/dev/null; then
        wait "$database_pid"
        exit 1
    fi
    sleep 1
done

export DATABASE_URL="jdbc:postgresql://127.0.0.1:5432/${POSTGRES_DB}"
export DATABASE_USER="$POSTGRES_USER"
export DATABASE_PASSWORD="$POSTGRES_PASSWORD"

gosu 10001:10001 java -jar /app/app.jar &
api_pid=$!
wait -n "$database_pid" "$api_pid" || exit $?
echo "An AutoStart service exited unexpectedly" >&2
exit 1
