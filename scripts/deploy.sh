#!/usr/bin/env bash
# Zero-downtime-ish deploy: pull, rebuild, migrate, restart.
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env ]]; then
  echo ".env not found. Copy .env.example to .env and fill in the values first." >&2
  exit 1
fi

git pull --ff-only
docker compose build
docker compose up -d
docker compose exec -T api alembic upgrade head
docker compose ps
echo "Deploy complete."
