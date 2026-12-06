#!/bin/sh
# Runs docker compose for data/dashboards/docker-compose.yml with whichever command exists:
# the `docker compose` plugin, or the standalone `docker-compose` (OrbStack on the owner's Mac).
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
file="$here/dashboards/docker-compose.yml"
if docker compose version >/dev/null 2>&1; then
  exec docker compose -f "$file" "$@"
elif command -v docker-compose >/dev/null 2>&1; then
  exec docker-compose -f "$file" "$@"
else
  echo "Neither 'docker compose' nor 'docker-compose' found. Install Docker (OrbStack on Mac)." >&2
  exit 1
fi
