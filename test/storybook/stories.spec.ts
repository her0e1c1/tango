import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

import { INITIAL_VIEWPORTS } from "@/storybook/storybookViewports";

interface AxeViolation {
  id: string;
  nodes: { target: string[] }[];
}

interface Preview {
  ready: () => Promise<void>;
  loadStory: (selection: { storyId: string }) => Promise<{
    storyGlobals: { viewport?: { value: string; isRotated?: boolean } };
  }>;
}

interface StoryFinished {
  storyId: string;
  status: string;
  reporters: { type: string; result: { violations?: AxeViolation[] } }[];
}

declare global {
  interface Window {
    __STORYBOOK_PREVIEW__?: Preview;
    __STORYBOOK_ADDONS_CHANNEL__?: {
      on: (event: "storyFinished", listener: (report: StoryFinished) => void) => void;
      emit: (event: "setCurrentStory", selection: { storyId: string; viewMode: "story" }) => void;
    };
  }
}

const viewports: Record<string, { styles: { width: string; height: string } }> = INITIAL_VIEWPORTS;

// Storybook's manager applies viewports, so a story opened directly in the preview iframe keeps the browser's size.
async function applyDeclaredViewport(page: Page, storyId: string) {
  const preview = await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__ as Preview);
  const declared = await preview.evaluate(async (loaded, id) => {
    await loaded.ready();
    return (await loaded.loadStory({ storyId: id })).storyGlobals.viewport;
  }, storyId);
  if (declared === undefined) return;
  const styles = viewports[declared.value]?.styles;
  if (styles === undefined) throw new Error(`Viewport "${declared.value}" is not registered in Storybook`);
  const width = Number.parseInt(styles.width, 10);
  const height = Number.parseInt(styles.height, 10);
  await page.setViewportSize(declared.isRotated ? { width: height, height: width } : { width, height });
}

const { entries } = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as {
  entries: Record<string, { id: string; type: string }>;
};

// docs/ui/README.md owns this contract. Every built story is covered, so a new story needs no registration here.
for (const { id } of Object.values(entries).filter(({ type }) => type === "story")) {
  test(id, async ({ page }) => {
    const errors: string[] = [];

    await test.step("Given: the viewport the story declares", async () => {
      page.on("pageerror", (error) => errors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.goto("/iframe.html");
      await applyDeclaredViewport(page, id);
    });

    const finished = await test.step("When: the story finishes rendering", () =>
      page.evaluateHandle(
        (storyId) =>
          new Promise<StoryFinished>((resolve) => {
            const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
            // Stories embedded in iframes report on the same channel, so accept only the story under test.
            channel?.on("storyFinished", (report) => {
              if (report.storyId === storyId) resolve(report);
            });
            channel?.emit("setCurrentStory", { storyId, viewMode: "story" });
          }),
        id
      ));

    await test.step("Then: it has no errors, accessibility violations, or horizontal overflow", async () => {
      const result = await finished.evaluate(({ status, reporters }) => ({
        status,
        accessibility:
          reporters
            .find(({ type }) => type === "a11y")
            ?.result.violations?.flatMap((rule) => rule.nodes.map(({ target }) => `${rule.id}: ${target.join(" ")}`)) ??
          "axe did not run",
        overflowPx: Math.max(
          ...[...document.querySelectorAll("*")]
            .filter((element) => {
              // Page shells scroll vertically and clip horizontally, so their overflow never widens the document.
              const { overflowX, overflowY } = getComputedStyle(element);
              return (
                element === document.documentElement || (overflowX === "hidden" && /^(auto|scroll)$/u.test(overflowY))
              );
            })
            .map((element) => element.scrollWidth - element.clientWidth)
        ),
      }));
      expect({ ...result, errors }).toEqual({ status: "success", accessibility: [], overflowPx: 0, errors: [] });
    });
  });
}
