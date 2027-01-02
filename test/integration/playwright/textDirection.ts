import type { Locator } from "@playwright/test";

/**
 * Tells on which side the reader starts a paragraph that ends with a full stop, and how far its first letter is from
 * that side of the element. Arabic in a left-to-right paragraph still has its full stop on the right.
 */
export const readingStart = (element: Locator, paragraph: string) =>
  element.evaluate((root, text) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node !== null && !node.textContent?.includes(text)) node = walker.nextNode();
    if (node === null) throw new Error(`The element does not show "${text}"`);
    const start = node.textContent?.indexOf(text) ?? 0;
    const [first, last] = [start, start + text.length - 1].map((offset) => {
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      return range.getBoundingClientRect();
    }) as [DOMRect, DOMRect];
    const box = root.getBoundingClientRect();
    return last.left < first.left
      ? { side: "right", gap: box.right - first.right }
      : { side: "left", gap: first.left - box.left };
  }, paragraph);
