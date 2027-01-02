// Temporary: captures before/after pictures for #2675 and #2687. Never merge.
import type { Locator, Page } from "@playwright/test";
import { callScenario, expect, open, readEvents, test } from "./fixtures";

test.use({ viewport: { width: 800, height: 600 } });

async function shoot(page: Page, name: string, marks: Record<string, Locator>, facts: object) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const boxes: Record<string, unknown> = {};
  for (const [key, locator] of Object.entries(marks)) boxes[key] = await locator.boundingBox();
  const png = (await page.screenshot({ animations: "disabled" })).toString("base64");
  console.log(`@@META ${name} ${JSON.stringify({ boxes, facts })}`);
  for (let i = 0; i * 2000 < png.length; i++)
    console.log(`@@PNG ${name} ${String(i).padStart(4, "0")} ${png.slice(i * 2000, (i + 1) * 2000)}`);
}

test("EVIDENCE-2675", async ({ page }) => {
  await open(page, "study-contracts", "session");
  const answer = page.getByRole("region", { name: "Study answer", exact: true });
  const progress = page.getByRole("slider", { name: "Study progress" });
  await page.getByRole("button", { name: "Show answer", exact: true }).click();
  await expect(answer).toContainText("Hola");
  await shoot(page, "2675-start", { progress }, {});
  await page.keyboard.press("3");
  await page.waitForTimeout(1500);
  const saved = (await readEvents(page)).filter((event) => event.name === "writeStudyAnswer");
  await shoot(
    page,
    "2675-pressed3",
    { progress },
    { answerShown: await answer.isVisible(), progress: await progress.inputValue(), saved: saved.map((e) => e.args[0]) }
  );
});

test("EVIDENCE-2687", async ({ page }) => {
  await open(page, "app", "account", { mode: "pending" });
  const signIn = page.getByRole("button", { name: "Sign in with Google", exact: true });
  const toast = page.getByRole("status", { name: "Toast notifications" });
  await signIn.click();
  await callScenario(page, "app", "finishAuth", { operation: "in", failure: false });
  await expect(toast).toContainText("Signed in.");
  await expect(page.getByText("Anonymous account", { exact: true })).toBeVisible();
  await shoot(
    page,
    "2687-signed-in",
    { signIn, toast },
    { enabled: await signIn.isEnabled(), busy: await signIn.getAttribute("aria-busy") }
  );
  await callScenario(page, "app", "setAccount", true);
  await expect(page.getByText("Signed in with Google", { exact: true })).toBeVisible();
  await shoot(page, "2687-linked", {}, {});
});
