/** A front taller than its surface is read by scrolling, so vertical swipes and arrow keys do not rate it. */
export const isLongFront = <Surface extends Element>(surface: Surface | null): surface is Surface =>
  surface !== null && surface.scrollHeight > surface.clientHeight;
