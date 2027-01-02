import type { Locator } from "@playwright/test";

/**
 * Measures the highest WCAG contrast ratio between any rendered pixel of a mark, such as a chart bar, and the first
 * opaque background behind it. Reading pixels keeps opacity, tints and patterns in the result.
 * Only whole pixels inside the mark count: an edge pixel can belong to a neighbour, such as the chart's axis line.
 */
export const markContrast = async (mark: Locator) => {
  await mark.scrollIntoViewIfNeeded();
  const box = await mark.boundingBox();
  if (box === null) throw new Error("The mark is not rendered");
  const x = Math.ceil(box.x);
  const y = Math.ceil(box.y);
  const clip = { x, y, width: Math.floor(box.x + box.width) - x, height: Math.floor(box.y + box.height) - y };
  if (clip.width < 1 || clip.height < 1) throw new Error("The mark covers no whole pixel");
  const png = (await mark.page().screenshot({ clip })).toString("base64");
  return mark.evaluate(async (element, data) => {
    const luminance = (rgb: ArrayLike<number>) =>
      [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
        const value = (rgb[index] ?? 0) / 255;
        return sum + weight * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      }, 0);
    const channels = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    let background: number[] | undefined;
    for (let node = element.parentElement; node !== null && background === undefined; node = node.parentElement) {
      const color = channels(getComputedStyle(node).backgroundColor);
      if ((color[3] ?? 1) === 1) background = color;
    }
    if (background === undefined) throw new Error("No opaque background behind the mark");
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
    if (context === null) throw new Error("No 2D canvas to read the mark's pixels");
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    const behind = luminance(background);
    let best = 1;
    for (let index = 0; index < pixels.length; index += 4) {
      const lit = luminance(pixels.subarray(index, index + 3));
      best = Math.max(best, (Math.max(lit, behind) + 0.05) / (Math.min(lit, behind) + 0.05));
    }
    return best;
  }, png);
};

/**
 * Measures WCAG contrast ratios for a control's bottom edge against the first opaque background behind it,
 * and for its `::after` thumb, when it draws one, against the control's own fill.
 * A control without a bottom border shows its edge with its own fill; a transparent edge measures 1.
 * Also measures the focus outline, when one is drawn, against that background, and the text color against the first
 * opaque background at or behind the element. Waits for running color transitions, so it reads the final colors.
 */
export const controlContrast = (control: Locator) =>
  control.evaluate(async (element) => {
    // A palette or state change fades colors, and a color read halfway belongs to neither look.
    const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
    await Promise.allSettled(transitions.map((transition) => transition.finished));
    const channels = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const weights = [0.2126, 0.7152, 0.0722];
    const luminance = (color: string) =>
      weights.reduce((sum, weight, index) => {
        const value = (channels(color)[index] ?? 0) / 255;
        return sum + weight * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      }, 0);
    const ratio = (first: string, second: string) => {
      const [a, b] = [luminance(first), luminance(second)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const opaque = (color: string) => (channels(color)[3] ?? 1) === 1;
    const background = (start: Element | null) => {
      for (let node: Element | null = start; node !== null; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor;
        if (opaque(color)) return color;
      }
      throw new Error("No opaque background behind the control");
    };
    const style = getComputedStyle(element);
    const edge = Number.parseFloat(style.borderBottomWidth) > 0 ? style.borderBottomColor : style.backgroundColor;
    const behind = background(element.parentElement);
    const thumb = getComputedStyle(element, "::after").backgroundColor;
    return {
      edge: ratio(opaque(edge) ? edge : behind, behind),
      thumb: opaque(thumb) ? ratio(thumb, background(element)) : undefined,
      text: ratio(style.color, background(element)),
      outline: style.outlineStyle === "none" ? undefined : ratio(style.outlineColor, behind),
    };
  });
