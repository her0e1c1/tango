import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test("PLAYWRIGHT-NOT-FOUND-01 an unknown URL shows the not-found page", async ({ app, screen }) => {
  // Given: A URL that matches no route.
  const unknownPath = "/no-such-page";

  // When: The user opens it.
  await app.open(unknownPath);

  // Then: The page says it was not found and offers a way home.
  await expect(screen.getByRole("heading", "Page not found", { level: 1 })).toBeVisible();
  await expect(screen.getByRole("button", "Go home")).toBeVisible();
});
