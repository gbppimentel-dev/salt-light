export function isCoverViewport({ width, height }) {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= 280 &&
    width <= 440 &&
    height >= 240 &&
    height <= 500 &&
    width / height >= 0.8 &&
    width / height <= 1.25
  );
}

export function updateCoverScreen(previous, { width, height, editing = false }) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)
    return previous || { cover: false, width: 0, height: 0 };

  if (width < 280 || width > 440 || height > 500)
    return { cover: false, width, height, keyboard: editing };

  if (editing) {
    if (!previous || Math.abs(width - previous.width) > 24)
      return { cover: false, width, height, keyboard: true, unfolded: Boolean(previous?.cover) };
    return { ...previous, keyboard: true };
  }

  if (
    previous?.keyboard &&
    Math.abs(width - previous.width) <= 24 &&
    (previous.unfolded || height < previous.height - 8)
  )
    return previous;

  return { cover: isCoverViewport({ width, height }), width, height, keyboard: false };
}

export function isCoverKeyboard(state, { height, scale = 1, open = false }) {
  return Boolean(
    state?.cover &&
    Number.isFinite(height) &&
    scale === 1 &&
    (open ? state.height - height > 8 : state.height - height >= 80),
  );
}
