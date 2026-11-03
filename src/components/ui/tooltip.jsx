import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getTooltipPosition } from "@/lib/tooltip-position";
import "@/styles/tooltip.css";

export default function Tooltip({ content, children, className = "" }) {
  const id = useId();
  const anchor = useRef(null);
  const bubble = useRef(null);
  const timer = useRef(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);

  function close() {
    window.clearTimeout(timer.current);
    setOpen(false);
    setPosition(null);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!open) return;
    const trigger = anchor.current.querySelector("button, a, input, [tabindex]") || anchor.current;
    const previous = trigger.getAttribute("aria-describedby");
    trigger.setAttribute("aria-describedby", [previous, id].filter(Boolean).join(" "));
    const rect = anchor.current.getBoundingClientRect();
    const tooltip = bubble.current.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    setPosition(getTooltipPosition(rect, tooltip, { width, height }));
    const dismiss = () => {
      setOpen(false);
      setPosition(null);
    };
    window.addEventListener("scroll", dismiss, { passive: true, capture: true });
    window.addEventListener("resize", dismiss);
    const escape = (event) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", escape);
    return () => {
      const descriptions = (trigger.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((description) => description && description !== id)
        .join(" ");
      if (descriptions) trigger.setAttribute("aria-describedby", descriptions);
      else trigger.removeAttribute("aria-describedby");
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open, id, content]);

  return (
    <span
      ref={anchor}
      className={`tooltip-anchor ${className}`.trim()}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setOpen(true), 300);
      }}
      onPointerLeave={() => {
        if (!anchor.current.contains(document.activeElement)) close();
      }}
      onFocusCapture={() => {
        window.clearTimeout(timer.current);
        setOpen(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      {children}
      {open &&
        createPortal(
          <span
            ref={bubble}
            id={id}
            role="tooltip"
            className="app-tooltip"
            data-positioned={Boolean(position)}
            data-side={position?.above ? "top" : "bottom"}
            style={{ left: position?.left ?? 0, top: position?.top ?? 0 }}
          >
            {content}
          </span>,
          document.body,
        )}
    </span>
  );
}
