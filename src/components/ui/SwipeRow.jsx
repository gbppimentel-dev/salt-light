// Adapted from React Bits SwipeRow. Commit only after the application's action succeeds.
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { getSwipeTarget } from "@/lib/swipe-row";
import "@/styles/task-interactions.css";

export default function SwipeRow({
  children,
  actions,
  onAction,
  open = false,
  onOpenChange,
  fullSwipe = false,
  disabled = false,
  label,
  actionWidth = 60,
}) {
  const root = useRef(null);
  const width = useRef(360);
  const [measuredWidth, setMeasuredWidth] = useState(360);
  const dragging = useRef(false);
  const cancelled = useRef(false);
  const locked = useRef(false);
  const animation = useRef(null);
  const [armed, setArmed] = useState(false);
  const armedRef = useRef(false);
  const [announcement, setAnnouncement] = useState("");
  const reduce = useReducedMotion();
  const controls = useDragControls();
  const x = useMotionValue(0);
  const effectiveActionWidth = Math.min(
    actionWidth,
    Math.max(48, (measuredWidth - 60) / actions.length),
  );
  const drawerWidth = actions.length * effectiveActionWidth;
  const railId = useId();
  const primaryScale = useTransform(x, (value) => Math.max(1, -value / Math.max(1, drawerWidth)));

  useMotionValueEvent(x, "change", (value) => {
    const next = fullSwipe && -value >= Math.max(width.current * 0.64, drawerWidth + 20);
    if (next !== armedRef.current) {
      armedRef.current = next;
      setArmed(next);
    }
  });

  function settle(nextOpen) {
    animation.current?.stop();
    animation.current = animate(
      x,
      nextOpen ? -drawerWidth : 0,
      reduce ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 37 },
    );
  }

  useEffect(() => {
    if (!root.current) return;
    const measure = () => {
      width.current = root.current?.clientWidth || 360;
      setMeasuredWidth(width.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      animation.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (dragging.current) return;
    animation.current?.stop();
    animation.current = animate(
      x,
      open && !disabled ? -drawerWidth : 0,
      reduce ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 37 },
    );
    return () => animation.current?.stop();
  }, [open, disabled, drawerWidth, reduce, x]);

  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) onOpenChange(false);
    }
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [open, onOpenChange]);

  async function perform(action) {
    if (disabled || locked.current) return;
    locked.current = true;
    setAnnouncement(`${action.label}…`);
    onOpenChange(false);
    settle(false);
    if (root.current?.querySelector(".swipe-row__rail")?.contains(document.activeElement))
      root.current.querySelector("[data-swipe-toggle]")?.focus({ preventScroll: true });
    try {
      const result = await onAction(action);
      setAnnouncement(result === false ? "Action cancelled" : `${action.label} finished`);
    } catch {
      setAnnouncement(`Could not ${action.label.toLowerCase()}. Please try again.`);
    } finally {
      locked.current = false;
    }
  }

  return (
    <div
      ref={root}
      className="swipe-row"
      data-swipe-row
      data-open={open}
      data-armed={armed}
      role="group"
      aria-label={label}
      style={{ "--swipe-width": `${drawerWidth}px` }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        onOpenChange(false);
        settle(false);
        root.current?.querySelector("[data-swipe-toggle]")?.focus({ preventScroll: true });
      }}
    >
      <div
        id={railId}
        className="swipe-row__rail"
        aria-hidden={!open}
        inert={open ? undefined : ""}
      >
        <motion.span
          className="swipe-row__commit-wash"
          style={{ scaleX: primaryScale }}
          aria-hidden="true"
        />
        {actions.map((action, index) => (
          <button
            key={action.id}
            type="button"
            className="swipe-row__action"
            data-action={action.id}
            disabled={disabled}
            onClick={() => perform(action)}
            style={{ width: effectiveActionWidth }}
          >
            {action.icon}
            <span>{index === 0 && armed ? "Release" : action.label}</span>
          </button>
        ))}
      </div>
      <motion.div
        className="swipe-row__surface"
        drag={disabled ? false : "x"}
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ left: -measuredWidth, right: 0 }}
        dragElastic={{ left: 0.08, right: 0.03 }}
        dragMomentum={false}
        style={{ x }}
        onPointerDown={(event) => {
          if (
            disabled ||
            event.button !== 0 ||
            event.target.closest("button, a, input, textarea, select")
          )
            return;
          cancelled.current = false;
          controls.start(event);
        }}
        onPointerCancel={() => {
          cancelled.current = true;
          dragging.current = false;
          onOpenChange(false);
          settle(false);
        }}
        onDragStart={() => {
          animation.current?.stop();
          dragging.current = true;
          onOpenChange(true);
        }}
        onDragEnd={(_, info) => {
          dragging.current = false;
          const target = getSwipeTarget({
            offset: x.get(),
            velocity: info.velocity.x,
            width: width.current,
            drawerWidth,
            fullSwipe,
            cancelled: cancelled.current,
          });
          if (target === "commit") {
            perform(actions[0]);
            return;
          }
          onOpenChange(target === "open");
          settle(target === "open");
        }}
      >
        {children({ railId })}
      </motion.div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
