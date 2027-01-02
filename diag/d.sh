set -x
mise run //sample:build > /dev/null 2>&1
(npm run storybook -- --ci --port 6006 --exact-port > d.log 2>&1 &); for i in $(seq 90); do curl -sf http://localhost:6006/index.json > /dev/null && break; sleep 1; done
timeout 60 node diag/quick.mjs cold
mkdir -p storybook-static; curl -sf http://localhost:6006/index.json > storybook-static/index.json
sed -i 's#const baseURL = .*#const baseURL = "http://localhost:6006";#; /webServer: {/,/^  },/d' playwright.storybook.config.ts
timeout 560 npx playwright test --config playwright.storybook.config.ts --reporter=line --workers=4 --shard=$1 2>&1 | tail -c 1500
pkill -f "storybook dev"; tail -c 6000 d.log
