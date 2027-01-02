start() { (npm run storybook -- --ci --host 127.0.0.1 --port 4176 --exact-port > "$1" 2>&1 &) ; for i in $(seq 200); do curl -sf http://127.0.0.1:4176/index.json > /dev/null && break; sleep 1; done; }
ls sample/build
start before.log; timeout 90 node diag/shot.mjs before "#error-message"; pkill -f "storybook dev"; sleep 2
sed 's/\x1b\[[0-9;]*m//g' before.log | head -60
sed -i 's#"storybook": "storybook dev"#"prestorybook": "test -f sample/build/output.json || npm run build:sample", "storybook": "storybook dev"#' package.json
start after.log; timeout 90 node diag/shot.mjs after "#storybook-docs h1"; pkill -f "storybook dev"; sleep 2
sed 's/\x1b\[[0-9;]*m//g' after.log | grep -v "^ *#" | tail -60
