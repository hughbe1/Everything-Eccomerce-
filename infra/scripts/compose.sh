#!/usr/bin/env bash
# Runs Docker Compose whichever way it's installed:
#   - "docker compose" (the plugin; GitHub's runners, Docker Desktop)
#   - "docker-compose" (the standalone binary; Homebrew + Colima)
# Usage (from the repo root): bash infra/scripts/compose.sh -f store/docker-compose.yml up -d
set -euo pipefail
if docker compose version >/dev/null 2>&1; then
  exec docker compose "$@"
elif command -v docker-compose >/dev/null 2>&1; then
  exec docker-compose "$@"
else
  echo "Docker Compose not found. Install it: brew install docker-compose (see infra/OWNER-SETUP.md step 1)." >&2
  exit 127
fi
