node diagnose/patch.mjs > /dev/null
npx playwright test --config playwright.integration.config.ts diagnose-probe --workers 1 --reporter dot > out.txt 2>&1
grep -a "RESULT\|passed\|failed\|Error" out.txt | grep -v "RAW PROT" | head -20
grep -ao "RAW PROTOCOL.*" out.txt | sort | uniq -c
true
