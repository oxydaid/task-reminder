#!/usr/bin/env bash
# Menjalankan backend (Go) dan frontend (Next.js) sekaligus untuk development.
# Pakai: bash run.sh   (Ctrl+C menghentikan keduanya)
cd "$(dirname "$0")" || exit 1

# Baca .env kalau ada (GOWA_*, ADMIN_PASSWORD, dan lainnya)
if [ -f .env ]; then
    set -a
    . <(tr -d '\r' < .env)
    set +a
fi
export BACKEND_PORT="${BACKEND_PORT:-8080}"
export PORT="${PORT:-3000}"
export FRONTEND_URL="${FRONTEND_URL:-http://localhost:$PORT}"

[ -d frontend/node_modules ] || pnpm install || exit 1

# Backend di-build dulu supaya yang dihentikan adalah server-nya, bukan "go run"
BIN="bin/dev-server$(go env GOEXE)"
(cd backend && go build -o "../$BIN" ./cmd/server) || exit 1

# Hanya hentikan proses milik skrip ini
trap 'kill $(jobs -p) 2>/dev/null' EXIT
trap 'exit' INT TERM

(cd backend && exec "../$BIN") &
(cd frontend && exec node node_modules/next/dist/bin/next dev -p "$PORT") &

# Kalau salah satu berhenti, hentikan juga yang lain
wait -n
