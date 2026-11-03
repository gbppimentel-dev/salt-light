export function startLandingEffects(root) {
  const document = root.ownerDocument;
  const view = document.defaultView;
  const cursor = root.querySelector(".landing-cursor-ring");
  const bursts = Array.from(root.querySelectorAll(".landing-click"));
  const pointer = view.matchMedia("(pointer: fine)");
  let enabled = pointer.matches;
  let visible = false;
  let frame = 0;
  let previousTime = 0;
  let x = 0;
  let y = 0;
  let scale = 1;
  let targetX = 0;
  let targetY = 0;
  let targetScale = 1;
  let burstIndex = 0;
  let particles;

  function queueFrame() {
    if (!frame) frame = view.requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = 0;
    const elapsed = previousTime ? Math.min(time - previousTime, 64) : 1000 / 60;
    const blend = 1 - Math.exp(-elapsed / 45);
    previousTime = time;
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    scale += (targetScale - scale) * blend;
    const settled =
      Math.abs(targetX - x) < 0.1 &&
      Math.abs(targetY - y) < 0.1 &&
      Math.abs(targetScale - scale) < 0.001;
    if (settled) {
      x = targetX;
      y = targetY;
      scale = targetScale;
      previousTime = 0;
    }
    cursor.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    if (!settled) queueFrame();
  }

  function accepts(event) {
    return enabled && !document.hidden && (!event.pointerType || event.pointerType === "mouse");
  }

  function hover(event) {
    if (!accepts(event)) return;
    targetScale = event.target.closest?.("button, a") ? 1.55 : 1;
    if (visible) queueFrame();
  }

  function move(event) {
    if (!accepts(event)) return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (!visible) {
      x = targetX;
      y = targetY;
      targetScale = event.target.closest?.("button, a") ? 1.55 : 1;
      scale = targetScale;
      cursor.style.opacity = "1";
      visible = true;
    }
    queueFrame();
  }

  function hide() {
    cursor.style.opacity = "0";
    visible = false;
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    particles?.flat().forEach((animation) => animation.cancel());
  }

  function click(event) {
    if (!accepts(event) || event.button !== 0 || !bursts.length) return;
    particles ??= bursts.map((burst) =>
      Array.from(burst.children, (particle, i) => {
        const angle = (i * Math.PI * 2) / burst.children.length;
        const rotation = `${(angle * 180) / Math.PI}deg`;
        const animation = particle.animate(
          [
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${rotation}) scale(1)` },
            {
              opacity: 0,
              transform: `translate3d(${Math.cos(angle) * 32}px, ${Math.sin(angle) * 32}px, 0) rotate(${rotation}) scale(0.2)`,
            },
          ],
          { duration: 650, easing: "ease-out", fill: "both" },
        );
        animation.cancel();
        return animation;
      }),
    );
    bursts[burstIndex].style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    particles[burstIndex].forEach((animation) => {
      animation.cancel();
      animation.play();
    });
    burstIndex = (burstIndex + 1) % bursts.length;
  }

  function pointerChanged(event) {
    enabled = event.matches;
    if (!enabled) hide();
  }

  function visibilityChanged() {
    if (document.hidden) hide();
  }

  view.addEventListener("pointermove", move, { passive: true });
  view.addEventListener("pointerover", hover, { passive: true });
  view.addEventListener("pointerdown", click, { passive: true });
  view.addEventListener("blur", hide);
  document.addEventListener("pointerleave", hide);
  document.addEventListener("visibilitychange", visibilityChanged);
  pointer.addEventListener("change", pointerChanged);

  return () => {
    hide();
    view.removeEventListener("pointermove", move);
    view.removeEventListener("pointerover", hover);
    view.removeEventListener("pointerdown", click);
    view.removeEventListener("blur", hide);
    document.removeEventListener("pointerleave", hide);
    document.removeEventListener("visibilitychange", visibilityChanged);
    pointer.removeEventListener("change", pointerChanged);
  };
}
