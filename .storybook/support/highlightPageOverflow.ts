// Stop at clipping boundaries such as scrollable code blocks and formulas.
// Prefer the innermost overflowing element to ancestors expanded by its content.
function overflowTargets(element: Element, edge: number): Element[] {
  const style = getComputedStyle(element);
  // Viewport-fixed subtrees cannot widen the page. A transformed ancestor can anchor a fixed element instead.
  if (style.position === "fixed" && (!("offsetParent" in element) || element.offsetParent === null)) return [];
  const clips = style.overflowX !== "visible";
  if (!clips) {
    const targets = Array.from(element.children).flatMap((child) => overflowTargets(child, edge));
    if (targets.length > 0) return targets;
  }
  const rect = element.getBoundingClientRect();
  // Unbroken text can extend beyond its own box without changing the box width.
  const right = clips ? rect.right : Math.max(rect.right, rect.left + element.clientLeft + element.scrollWidth);
  return rect.height > 0 && right > edge ? [element] : [];
}

export function highlightPageOverflow(doc: Document, report: (result: string) => void) {
  const root = doc.scrollingElement ?? doc.documentElement;
  const style = doc.createElement("style");
  style.textContent = "[data-page-overflow] { outline: 3px solid #ef4444 !important; outline-offset: -3px; }";
  doc.head.append(style);

  function clear() {
    for (const element of doc.querySelectorAll("[data-page-overflow]")) element.removeAttribute("data-page-overflow");
  }

  function measure() {
    clear();
    const excess = root.scrollWidth - root.clientWidth;
    if (excess <= 0) {
      report("");
      return;
    }
    const edge = root.clientWidth - root.scrollLeft;
    const targets = overflowTargets(doc.body, edge);
    for (const element of targets) element.setAttribute("data-page-overflow", "");
    const [first] = targets;
    const label = first?.getAttribute("aria-label") || first?.id || first?.localName;
    report(`+${excess} px page overflow${label ? ` · ${label}` : ""}`);
  }

  const changes = new MutationObserver(measure);
  changes.observe(doc.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: ["style", "class", "open", "hidden"],
  });
  const resize = new ResizeObserver(measure);
  resize.observe(doc.documentElement);
  resize.observe(doc.body);
  doc.defaultView?.addEventListener("resize", measure);
  measure();
  return () => {
    changes.disconnect();
    resize.disconnect();
    doc.defaultView?.removeEventListener("resize", measure);
    clear();
    style.remove();
  };
}
