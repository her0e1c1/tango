# CARD-EDIT-10 as it was before #2565.
sed -i '/toBeEnabled();/{/Save changes/d}' test/integration/playwright/card-contracts.spec.ts
git diff --stat
for round in 1 2 3; do
  DEBUG=pw:protocol npx playwright test --config playwright.integration.config.ts \
    -g 'PLAYWRIGHT-STUDY-SESSION-65 shows the next front|PLAYWRIGHT-CARD-EDIT-10.*form-candidate' \
    --repeat-each 60 --retries 0 --workers 6 --reporter line 2>&1 | node diagnose/filter.mjs
done
