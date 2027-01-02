set -x
start() { rm -f "$1"; (npm run storybook -- --ci --port 6006 --exact-port > "$1" 2>&1 &) ; for i in $(seq 90); do curl -sf http://localhost:6006/index.json > /dev/null && break; sleep 1; done; }
stop() { pkill -f "storybook dev" || true; sleep 3; }
mkdir -p diag-out
echo "### A: cold cache, no sample build"
rm -rf node_modules/.cache node_modules/.vite sample/build
start diag-out/A.log; node diag/open.mjs A-cold http://localhost:6006/ 45000; node diag/open.mjs A-warm http://localhost:6006/ 15000; stop; cat diag-out/A.log
echo "### B: with sample build, cold cache"
mise run //sample:build
rm -rf node_modules/.cache node_modules/.vite
start diag-out/B.log; node diag/open.mjs B-cold http://localhost:6006/ 45000; node diag/open.mjs B-warm http://localhost:6006/ 15000; stop
echo "### C: restart with warm cache"
start diag-out/C.log; node diag/open.mjs C-warm http://localhost:6006/ 15000
node diag/open.mjs C-127 http://127.0.0.1:6006/ 10000
echo "### D: every story on the dev server"
mkdir -p storybook-static; curl -sf http://localhost:6006/index.json > storybook-static/index.json
sed -i 's#const baseURL = .*#const baseURL = "http://localhost:6006";#; /webServer: {/,/^  },/d' playwright.storybook.config.ts
timeout 900 npx playwright test --config playwright.storybook.config.ts --reporter=line 2>&1 | tail -c 20000
stop; cat diag-out/B.log diag-out/C.log
