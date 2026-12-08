#!/usr/bin/env bash
# Launches, checks, and removes one isolated Tango instance for verification.
# Usage: control.sh launch | doctor <run-id> | drive <run-id> <scenario.mjs> | cleanup <run-id>
set -euo pipefail

repo=$(cd "$(dirname "$0")/../../../.." && pwd -P)
home=${TANGO_VERIFY_HOME:-$HOME/.cache/tango-verify}
cd "$repo"
# gcloud is only used for deployment, and its mise install can fail on macOS; the emulator runs in Docker.
export MISE_DISABLE_TOOLS=gcloud

die() { echo "FAIL: $*" >&2; exit 1; }

compose() {
  docker compose -p "$project" --env-file .env.dev \
    -f .devcontainer/compose.yaml -f .devcontainer/compose.local.yaml "$@"
}

free_port() {
  local port=$1
  while lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; do port=$((port + 1)); done
  echo "$port"
}

load() {
  [[ ${1:-} ]] || die "run id required"
  run_dir=$home/$1
  [[ -f $run_dir/run.env ]] || die "no live run at $run_dir"
  # shellcheck disable=SC1091
  source "$run_dir/run.env"
  [[ $run_repo == "$repo" ]] || die "run $1 belongs to $run_repo, not $repo"
  export VITE_DB_PORT=$db_port VITE_AUTH_PORT=$auth_port
}

app_pid_is_ours() {
  [[ ${app_pid:-} ]] && lsof -a -p "$app_pid" -d cwd -Fn 2>/dev/null | grep -qx "n$repo" &&
    ps -p "$app_pid" -o command= | grep -q "vite.js dev .*--port $app_port "
}

launch() {
  local run_id
  run_id=$(date +%Y%m%d-%H%M%S)-$$
  run_dir=$home/$run_id
  project=tango-verify-$run_id

  mise run init
  mise run //sample:build
  # Build before choosing ports so a slow image build does not widen the window for another launch to take them.
  db_port=0 auth_port=0 compose build auth
  app_port=$(free_port 4300)
  db_port=$(free_port 8300)
  auth_port=$(free_port 9300)
  export VITE_DB_PORT=$db_port VITE_AUTH_PORT=$auth_port
  mkdir -p "$run_dir/evidence"
  {
    echo "run_repo='$repo'"
    echo "project=$project"
    echo "app_port=$app_port"
    echo "db_port=$db_port"
    echo "auth_port=$auth_port"
  } >"$run_dir/run.env"
  echo "RUN_ID=$run_id"
  trap '[[ $? == 0 ]] || echo "launch failed; run: $0 cleanup '"$run_id"'" >&2' EXIT
  compose up --wait --wait-timeout 180 -d db auth

  local node
  node=$(mise which node)
  # Start Vite without an npm wrapper so $! is the server itself; vite.config.ts still expects npm's version variable.
  npm_package_version=$("$node" -p 'require("./package.json").version') nohup "$node" node_modules/vite/bin/vite.js dev \
    --mode dev --host 127.0.0.1 --port "$app_port" --strictPort >"$run_dir/vite.log" 2>&1 </dev/null &
  app_pid=$!
  echo "app_pid=$app_pid" >>"$run_dir/run.env"
  for _ in $(seq 60); do
    curl -fsS -o /dev/null "http://127.0.0.1:$app_port/" 2>/dev/null && break
    kill -0 "$app_pid" 2>/dev/null || { cat "$run_dir/vite.log" >&2; die "vite exited"; }
    sleep 1
  done
  doctor "$run_id"
}

doctor() {
  load "$1"
  app_pid_is_ours || die "app process ${app_pid:-<none>} is not this run's Vite server"
  lsof -nP -a -p "$app_pid" -iTCP:"$app_port" -sTCP:LISTEN >/dev/null || die "app port $app_port not owned by $app_pid"
  local healthy served
  healthy=$(compose ps --format '{{.Service}} {{.Health}}' | grep -c ' healthy$' || true)
  [[ $healthy == 2 ]] || die "expected healthy db and auth, got $healthy"
  curl -fsS "http://localhost:$auth_port/" | grep -q '"ready": *true' || die "auth emulator not ready"
  curl -fsS -o /dev/null -H 'Authorization: Bearer owner' \
    "http://localhost:$db_port/v1/projects/demo-tango/databases/(default)/documents/deck" || die "firestore emulator not ready"
  # The served module proves the browser will talk to this run's emulators and not a real Firebase project.
  served=$(curl -fsS "http://127.0.0.1:$app_port/src/shared/firebase/index.ts")
  for pair in "VITE_PROJECT_ID\": *\"demo-tango" "VITE_DB_PORT\": *\"$db_port\"" "VITE_AUTH_PORT\": *\"$auth_port\""; do
    grep -q "$pair" <<<"$served" || die "served app env does not match: $pair"
  done
  echo "OK url=http://127.0.0.1:$app_port db=$db_port auth=$auth_port project=$project"
  echo "OK source=$repo head=$(git rev-parse --short HEAD) changed_files=$(git status --porcelain | wc -l | tr -d ' ')"
  echo "OK evidence=$run_dir/evidence"
}

drive() {
  # Doctor first: a stale run id must never drive whatever now listens on its old port.
  doctor "$1"
  local scenario=$2
  [[ $scenario == /* ]] || die "scenario path must be absolute"
  # Provenance is read now because HEAD and the worktree may change before anyone reads the report.
  RUN_DIR=$run_dir APP_PORT=$app_port DB_PORT=$db_port GIT_HEAD=$(git rev-parse HEAD) GIT_STATUS=$(git status --porcelain) \
    mise x -- node "$repo/.claude/skills/verify-tango/scripts/drive.mjs" "$scenario"
}

cleanup() {
  load "$1"
  if app_pid_is_ours; then
    kill "$app_pid"
  elif [[ ${app_pid:-} ]] && kill -0 "$app_pid" 2>/dev/null; then
    die "pid $app_pid is alive but not recognised as this run's Vite; inspect it before cleanup"
  fi
  [[ -f $run_dir/vite.log ]] && cp "$run_dir/vite.log" "$run_dir/evidence/vite.log"
  compose down --volumes --remove-orphans
  rm -rf "$run_dir/profile" "$run_dir/run.env" "$run_dir/vite.log"
  echo "OK cleaned; evidence kept at $run_dir/evidence"
}

case ${1:-} in
  launch) launch ;;
  doctor) doctor "${2:-}" ;;
  drive) drive "${2:-}" "${3:-}" ;;
  cleanup) cleanup "${2:-}" ;;
  *) die "usage: control.sh launch | doctor <run-id> | drive <run-id> <scenario.mjs> | cleanup <run-id>" ;;
esac
