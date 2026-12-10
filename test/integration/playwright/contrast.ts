import type { Locator } from "@playwright/test";

/**
 * Measures WCAG contrast ratios for a control's bottom edge against the first opaque background behind it,
 * and for its `::after` thumb, when it draws one, against the control's own fill.
 * A control without a bottom border shows its edge with its own fill; a transparent edge measures 1.
 */
export const controlContrast = (control: Locator) =>
  control.evaluate((element) => {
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
    };
  });
