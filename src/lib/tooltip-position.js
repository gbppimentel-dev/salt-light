export function getTooltipPosition(anchor, bubble, viewport) {
  const inset = 12;
  const above =
    anchor.bottom + bubble.height + 20 > viewport.height && anchor.top > bubble.height + 20;
  const desiredTop = above ? anchor.top - bubble.height - 9 : anchor.bottom + 9;
  return {
    left: Math.max(
      inset,
      Math.min(
        anchor.left + anchor.width / 2 - bubble.width / 2,
        viewport.width - bubble.width - inset,
      ),
    ),
    top: Math.max(inset, Math.min(desiredTop, viewport.height - bubble.height - inset)),
    above,
  };
}
