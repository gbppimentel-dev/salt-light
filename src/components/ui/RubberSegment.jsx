// Adapted from React Bits RubberSegment, with the existing Framer Motion runtime.
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useLayoutEffect, useRef } from "react";
import "@/styles/task-interactions.css";

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const ease = [0.23, 1, 0.32, 1];

export default function RubberSegment({ items, value, onChange, label = "Goal schedule" }) {
  const root = useRef(null);
  const buttons = useRef([]);
  const slots = useRef([]);
  const drag = useRef(null);
  const active = useRef(value);
  const timer = useRef(null);
  const generation = useRef(0);
  const config = useRef({ items, value, onChange });
  config.current = { items, value, onChange };
  const reduce = useReducedMotion();
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const width = useMotionValue(0);
  const clipPath = useTransform(
    [left, right, width],
    ([l, r, w]) => `inset(0 ${Math.max(0, w - r)}px 0 ${Math.max(0, l)}px round 11px)`,
  );
  const listKey = items.map((item) => item.value).join("|");

  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      if (!live || !root.current) return;
      const bounds = root.current.getBoundingClientRect();
      slots.current = buttons.current.map((button) => {
        const rect = button.getBoundingClientRect();
        return {
          left: rect.left - bounds.left - root.current.clientLeft - 4,
          right: rect.right - bounds.left - root.current.clientLeft - 4,
        };
      });
      width.set(root.current.clientWidth - 8);
      const index = Math.max(
        0,
        config.current.items.findIndex((item) => item.value === config.current.value),
      );
      const slot = slots.current[index];
      clearTimeout(timer.current);
      generation.current += 1;
      if (slot) {
        left.jump(slot.left);
        right.jump(slot.right);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root.current);
    document.fonts?.ready.then(measure);
    return () => {
      live = false;
      observer.disconnect();
      clearTimeout(timer.current);
      left.stop();
      right.stop();
    };
  }, [listKey, left, right, width]);

  useEffect(() => {
    if (active.current === value || drag.current) return;
    active.current = value;
    const slot = slots.current[items.findIndex((item) => item.value === value)];
    if (slot) {
      left.jump(slot.left);
      right.jump(slot.right);
    }
  }, [value, items, left, right]);

  function moveTo(index) {
    const slot = slots.current[index];
    if (!slot) return;
    clearTimeout(timer.current);
    const turn = ++generation.current;
    const before = active.current;
    active.current = items[index].value;
    if (before !== active.current) onChange(active.current);
    if (reduce) {
      left.jump(slot.left);
      right.jump(slot.right);
      return;
    }
    const low = Math.min(left.get(), slot.left);
    const high = Math.max(right.get(), slot.right);
    animate(left, low, { duration: 0.16, ease });
    animate(right, high, { duration: 0.16, ease });
    timer.current = setTimeout(() => {
      if (turn !== generation.current) return;
      const spring = { type: "spring", stiffness: 480, damping: 33 };
      animate(left, slot.left, spring);
      animate(right, slot.right, spring);
    }, 110);
  }

  function release(event, cancelled = false) {
    const grip = drag.current;
    if (!grip || grip.id !== event.pointerId) return;
    drag.current = null;
    root.current?.removeAttribute("data-held");
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* Pointer may already be released by native scrolling. */
    }
    if (cancelled) {
      const slot = slots.current[items.findIndex((item) => item.value === active.current)];
      if (slot) {
        left.jump(slot.left);
        right.jump(slot.right);
      }
      return;
    }
    if (!grip.moved) {
      moveTo(grip.index);
      return;
    }
    const recent = grip.history.filter(([time]) => event.timeStamp - time <= 100);
    const first = recent[0],
      last = recent.at(-1);
    const velocity = recent.length > 1 ? (last[1] - first[1]) / Math.max(1, last[0] - first[0]) : 0;
    const center = (left.get() + right.get()) / 2 + clamp(velocity * 65, -80, 80);
    const nearest = slots.current.reduce(
      (best, slot, index) =>
        Math.abs((slot.left + slot.right) / 2 - center) <
        Math.abs((slots.current[best].left + slots.current[best].right) / 2 - center)
          ? index
          : best,
      0,
    );
    moveTo(nearest);
  }

  return (
    <div ref={root} className="rubber-segment" role="radiogroup" aria-label={label}>
      {items.map((item, index) => (
        <button
          key={item.value}
          ref={(element) => {
            buttons.current[index] = element;
          }}
          type="button"
          role="radio"
          aria-checked={value === item.value}
          aria-label={item.ariaLabel}
          tabIndex={value === item.value ? 0 : -1}
          className="rubber-segment__item"
          onClick={(event) => {
            if (event.detail === 0) moveTo(index);
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || drag.current) return;
            const box = root.current.getBoundingClientRect();
            const innerLeft = box.left + root.current.clientLeft + 4;
            const x = event.clientX - innerLeft;
            const canDrag = value === item.value;
            drag.current = {
              id: event.pointerId,
              index,
              start: x,
              canDrag,
              moved: false,
              originLeft: left.get(),
              originRight: right.get(),
              boxLeft: innerLeft,
              history: [[event.timeStamp, x]],
            };
            if (canDrag) {
              clearTimeout(timer.current);
              generation.current += 1;
              left.stop();
              right.stop();
            }
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const grip = drag.current;
            if (!grip || grip.id !== event.pointerId || !grip.canDrag) return;
            const x = event.clientX - grip.boxLeft;
            const distance = x - grip.start;
            if (!grip.moved && Math.abs(distance) < 7) return;
            grip.moved = true;
            root.current.setAttribute("data-held", "");
            const size = grip.originRight - grip.originLeft;
            const limit = width.get() - size;
            const next = grip.originLeft + distance;
            const l = next < 0 ? next * 0.18 : next > limit ? limit + (next - limit) * 0.18 : next;
            left.set(l);
            right.set(l + size);
            grip.history.push([event.timeStamp, x]);
            if (grip.history.length > 8) grip.history.shift();
          }}
          onPointerUp={(event) => release(event)}
          onPointerCancel={(event) => release(event, true)}
          onLostPointerCapture={(event) => release(event, true)}
          onKeyDown={(event) => {
            const offset = ["ArrowRight", "ArrowDown"].includes(event.key)
              ? 1
              : ["ArrowLeft", "ArrowUp"].includes(event.key)
                ? -1
                : 0;
            if (!offset && !["Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? items.length - 1
                  : clamp(index + offset, 0, items.length - 1);
            moveTo(next);
            buttons.current[next]?.focus();
          }}
        >
          {item.label}
        </button>
      ))}
      <motion.div className="rubber-segment__thumb" aria-hidden="true" style={{ clipPath }}>
        {items.map((item) => (
          <span key={item.value} className="rubber-segment__copy">
            {item.label}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
