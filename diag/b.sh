set -x
start() { rm -f "$1"; (npm run storybook -- --ci --port 6006 --exact-port > "$1" 2>&1 &) ; for i in $(seq 90); do curl -sf http://localhost:6006/index.json > /dev/null && break; sleep 1; done; }
stop() { pkill -f "storybook dev" || true; sleep 3; }
mkdir -p diag-out
echo "### B: with sample build, cold cache"
mise run //sample:build
rm -rf node_modules/.cache node_modules/.vite
start diag-out/B.log; node diag/open.mjs B-cold http://localhost:6006/ 45000; node diag/open.mjs B-warm http://localhost:6006/ 15000; stop
echo "### C: restart with warm cache"
start diag-out/C.log; node diag/open.mjs C-warm http://localhost:6006/ 15000
node diag/open.mjs C-127 http://127.0.0.1:6006/ 10000
stop; cat diag-out/B.log diag-out/C.log
