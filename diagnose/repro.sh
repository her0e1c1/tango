# CARD-EDIT-10 as it was before #2565.
sed -i '/toBeEnabled();/{/Save changes/d}' test/integration/playwright/card-contracts.spec.ts
git diff --stat
node diagnose/patch.mjs
for round in 1; do
  timeout 300 npx playwright test --config playwright.integration.config.ts \
    -g 'PLAYWRIGHT-STUDY-SESSION-65 shows the next front|PLAYWRIGHT-CARD-EDIT-10.*form-candidate' \
    --repeat-each 60 --retries 0 --workers 6 --trace off --reporter dot > out.txt 2>&1
  grep -a "RAW PROTOCOL" out.txt | sort | uniq -c
  grep -a "  Error:\|› .*›" out.txt | cut -c1-230 | sort | uniq -c | sort -rn | head -12
  grep -a "passed\|failed (" out.txt
done
true
