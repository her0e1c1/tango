set -x
start() { rm -f "$1"; (npm run storybook -- --ci --port 6006 --exact-port > "$1" 2>&1 &) ; for i in $(seq 90); do curl -sf http://localhost:6006/index.json > /dev/null && break; sleep 1; done; }
stop() { pkill -f "storybook dev" || true; sleep 3; }
mkdir -p diag-out
echo "### A: cold cache, no sample build"
rm -rf node_modules/.cache node_modules/.vite sample/build
start diag-out/A.log; node diag/open.mjs A-cold http://localhost:6006/ 45000; node diag/open.mjs A-warm http://localhost:6006/ 15000; stop; cat diag-out/A.log
