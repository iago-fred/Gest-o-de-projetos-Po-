#!/usr/bin/env bash
# Atualiza o código e sobe a stack na VPS. Rode de dentro desta pasta.
set -euo pipefail
cd "$(dirname "$0")"

git pull --ff-only
docker compose up -d --build
docker compose ps
