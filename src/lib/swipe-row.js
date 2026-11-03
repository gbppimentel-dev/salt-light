export function getSwipeTarget({
  offset,
  velocity = 0,
  width,
  drawerWidth,
  fullSwipe = false,
  commitAt = 0.64,
  cancelled = false,
}) {
  if (cancelled) return "closed";
  const exposed = Math.max(0, -offset);
  const threshold = Math.max(width * commitAt, drawerWidth + 20);
  if (fullSwipe && threshold <= width && exposed >= threshold) return "commit";
  const projected = exposed - Math.max(-1200, Math.min(1200, velocity)) * 0.13;
  return projected > drawerWidth * 0.45 ? "open" : "closed";
}
