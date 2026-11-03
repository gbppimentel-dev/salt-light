export function moveViewport(element, { nearest = false, extra = 18, signal } = {}) {
  if (!element || signal?.aborted) return Promise.resolve();
  const header = document.querySelector(".workspace-header")?.getBoundingClientRect().bottom || 80;
  const rect = element.getBoundingClientRect();
  if (nearest && rect.top >= header + extra && rect.bottom < window.innerHeight - 20)
    return Promise.resolve();
  const available = window.innerHeight - header - extra - 20;
  const destination =
    nearest && rect.height <= available && rect.top >= header + extra
      ? window.scrollY + rect.bottom - window.innerHeight + 20
      : window.scrollY + rect.top - header - extra;
  const target = Math.max(
    0,
    Math.min(destination, document.documentElement.scrollHeight - window.innerHeight),
  );
  const reduced = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  window.scrollTo({ top: target, behavior: reduced ? "instant" : "smooth" });
  if (reduced || Math.abs(window.scrollY - target) < 2) return Promise.resolve();
  return new Promise((resolve) => {
    const start = performance.now();
    let previous = window.scrollY,
      still = 0;
    function frame(now) {
      if (signal?.aborted) return resolve();
      still = Math.abs(window.scrollY - previous) < 0.5 ? still + 1 : 0;
      previous = window.scrollY;
      if (
        Math.abs(window.scrollY - target) < 2 ||
        (still > 4 && now - start > 120) ||
        now - start > 1200
      )
        return resolve();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
