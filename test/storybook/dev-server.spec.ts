import { expect, test } from "@playwright/test";

// The other Storybook checks generate the sample data first or never open a browser, so they miss a module that the
// development server cannot load.
// The component catalog opens first and imports most story files, so one visit covers their modules.
test("the development server opens in a browser without errors", async ({ page }) => {
  const errors: string[] = [];
  const preview = page.frameLocator("#storybook-preview-iframe");
  const catalog = preview.getByRole("heading", { level: 1, name: "Component catalog" });

  await test.step("Given: a page that records browser errors", () => {
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} (${message.location().url})`);
    });
  });

  await test.step("When: Storybook opens its first page", async () => {
    await page.goto("/");
    await expect(catalog.or(preview.locator("#error-message")).filter({ visible: true })).toBeVisible();
  });

  await test.step("Then: it shows the component catalog without errors", async () => {
    expect(errors).toEqual([]);
    // The catalog embeds each story in its own frame, which loads after the page.
    const story = preview.frameLocator('iframe[src*="shared-forms-button--variant-and-size"]');
    await expect(story.getByRole("button", { name: "primary sm" })).toBeVisible();
  });
});
