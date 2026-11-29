#!/usr/bin/env bash
set -euo pipefail

export BETTER_AUTH_URL="${BETTER_AUTH_URL:-${RENDER_EXTERNAL_URL:?Render HTTPS origin is required}}"
: "${DATABASE_URL:?Render PostgreSQL connection is required}"
npm run db:migrate
npm run deploy:check -- --production --require-voice
exec node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-10000}"
