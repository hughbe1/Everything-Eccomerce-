#!/usr/bin/env bash
# Runs install, lint, typecheck, test and build for one Node app folder.
# Usage: .github/scripts/node-checks.sh <app-dir>
# Each step runs only if the app defines that npm script, so a young app
# with fewer scripts still passes. Missing scripts are listed in the job summary.
set -euo pipefail

dir="${1:?usage: node-checks.sh <app-dir>}"
cd "$dir"

if [[ ! -f package.json ]]; then
  echo "::notice title=${dir}::No package.json, skipping."
  exit 0
fi

has_script() {
  node -e "process.exit(require('./package.json').scripts?.['$1'] ? 0 : 1)"
}

echo "::group::${dir}: install"
if [[ -f package-lock.json ]]; then
  npm ci --no-audit --no-fund
else
  echo "::warning title=${dir}::No package-lock.json. Commit one so installs are repeatable."
  npm install --no-audit --no-fund
fi
echo "::endgroup::"

missing=()
for step in lint typecheck test build; do
  if has_script "$step"; then
    echo "::group::${dir}: npm run ${step}"
    npm run "$step"
    echo "::endgroup::"
  else
    missing+=("$step")
  fi
done

if (( ${#missing[@]} )); then
  msg="${dir}: no npm script for: ${missing[*]}"
  echo "::notice title=${dir}::${msg}"
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    echo "- ${msg}" >> "$GITHUB_STEP_SUMMARY"
  fi
fi
