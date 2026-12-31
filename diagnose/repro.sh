# CARD-EDIT-10 as it was before #2565.
sed -i '/toBeEnabled();/{/Save changes/d}' test/integration/playwright/card-contracts.spec.ts
# A small young generation makes garbage collections frequent.
[ "$GC" = small ] && sed -i 's|executablePath === undefined.*|{ launchOptions: { args: ["--js-flags=--max-semi-space-size=1"] } }),|' playwright.integration.config.ts
git diff
node diagnose/patch.mjs > /dev/null
timeout 420 npx playwright test --config playwright.integration.config.ts \
  -g 'PLAYWRIGHT-STUDY-SESSION-65 shows the next front|PLAYWRIGHT-CARD-EDIT-10.*form-candidate' \
  --repeat-each 60 --retries 0 --workers 6 --reporter dot > out.txt 2>&1
grep -ao "RAW PROTOCOL.*" out.txt | sort | uniq -c
grep -a "  Error:\|[0-9]) .*› .*›" out.txt | sed 's/^ *[0-9]*) //' | cut -c1-230 | sort | uniq -c | sort -rn | head -12
grep -a "[0-9] passed\|[0-9] failed" out.txt
true
