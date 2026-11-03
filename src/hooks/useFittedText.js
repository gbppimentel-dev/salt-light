import { useLayoutEffect, useRef } from "react";

export default function useFittedText(content) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame;
    let active = true;
    function fit() {
      if (!active || !element.clientWidth || !element.clientHeight) return;
      const styles = getComputedStyle(element);
      const body = element.firstElementChild || element;
      let low = 12;
      let high = parseFloat(styles.getPropertyValue("--verse-font-max")) || 20;
      // Measure only when the text, its frame, or the loaded font changes.
      for (let step = 0; step < 7; step += 1) {
        const size = (low + high) / 2;
        element.style.fontSize = `${size}px`;
        if (body.scrollHeight <= element.clientHeight && body.scrollWidth <= element.clientWidth)
          low = size;
        else high = size;
      }
      element.style.fontSize = `${Math.floor(low * 10) / 10}px`;
    }
    function schedule() {
      if (!active) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    }
    fit();
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    document.fonts?.ready.then(schedule);
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [content]);

  return ref;
}
