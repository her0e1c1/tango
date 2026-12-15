import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test("an unknown URL shows the not-found page", async ({ app, screen }) => {
  await app.open("/no-such-page");

  await expect(screen.getByRole("heading", "Page not found", { level: 1 })).toBeVisible();
});
