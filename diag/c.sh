set -x
start() { (npm run storybook -- --ci --port 6006 --exact-port > "$1" 2>&1 &) ; for i in $(seq 90); do curl -sf http://localhost:6006/index.json > /dev/null && break; sleep 1; done; }
stop() { pkill -f "storybook dev" || true; sleep 2; }
mkdir -p diag-out; mise run //sample:build > /dev/null 2>&1
for n in 1 2 3 4; do
  find node_modules -maxdepth 3 -type d \( -name .vite -o -path '*/.cache/*' \) -prune -print -exec rm -rf {} +
  start diag-out/c$n.log; timeout 60 node diag/quick.mjs cold$n; timeout 60 node diag/quick.mjs reload$n; stop
done
start diag-out/warm.log; timeout 60 node diag/quick.mjs warm; timeout 200 node diag/quick.mjs docs; stop; cat diag-out/c1.log diag-out/warm.log
