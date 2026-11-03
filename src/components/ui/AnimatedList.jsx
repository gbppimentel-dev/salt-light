// React Bits AnimatedList-inspired reveal and selection, with list semantics for actionable rows.
import { AnimatePresence, LayoutGroup, motion, usePresence, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import "@/styles/task-interactions.css";

function AnimatedTaskItem({ item, index, selected, onSelect, viewport, reduce, children }) {
  const [present, remove] = usePresence();
  const element = useRef(null);
  useEffect(() => {
    if (present) return;
    if (element.current?.contains(document.activeElement))
      viewport.current?.focus({ preventScroll: true });
    // Nested checkbox and swipe animations must not keep an invisible deleted row mounted.
    const timer = setTimeout(remove, reduce ? 0 : 260);
    return () => clearTimeout(timer);
  }, [present, remove, reduce, viewport]);
  return (
    <motion.li
      ref={element}
      layout="position"
      data-list-row={present ? "" : undefined}
      data-item-id={item.id}
      data-selected={selected}
      data-exiting={!present}
      aria-hidden={!present || undefined}
      inert={present ? undefined : ""}
      className="animated-task-list__item"
      initial={reduce ? false : { opacity: 0, y: 10 }}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0 } }
          : { opacity: 0, height: 0, overflow: "hidden", transition: { duration: 0.22 } }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ root: viewport, once: true, amount: 0.12 }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              duration: 0.36,
              delay: Math.min(index, 4) * 0.035,
              layout: { type: "spring", stiffness: 380, damping: 36 },
            }
      }
      onPointerEnter={onSelect}
      onFocusCapture={onSelect}
    >
      {selected && present && (
        <motion.span
          className="animated-task-list__indicator"
          layoutId="task-focus"
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 36 }}
          aria-hidden="true"
        />
      )}
      {children}
    </motion.li>
  );
}

export default function AnimatedList({ items, renderItem, label, empty, expanded = false }) {
  const viewport = useRef(null);
  const [selected, setSelected] = useState(null);
  const reduce = useReducedMotion();
  const id = useId();

  function navigate(event) {
    if (
      event.defaultPrevented ||
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.target.closest(
        "input, textarea, select, [role=combobox], [data-choice-menu], .custom-calendar, .intention-editor, .swipe-row__rail",
      )
    )
      return;
    const rows = [...viewport.current.querySelectorAll("[data-list-row]")];
    if (!rows.length) return;
    event.preventDefault();
    const current = rows.findIndex((row) => row.contains(document.activeElement));
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? rows.length - 1
          : event.key === "ArrowDown"
            ? Math.min(rows.length - 1, current + 1)
            : Math.max(0, current < 0 ? rows.length - 1 : current - 1);
    const target = rows[next];
    const control = [...target.querySelectorAll("button:not(:disabled), a[href]")].find(
      (element) =>
        !element.closest("[inert], [aria-hidden=true]") && element.getClientRects().length,
    );
    control?.focus({ preventScroll: true });
    target.scrollIntoView({ block: "nearest", behavior: reduce ? "instant" : "smooth" });
    setSelected(target.getAttribute("data-item-id"));
  }

  return (
    <LayoutGroup id={id}>
      <div
        ref={viewport}
        className="animated-task-list"
        data-expanded={expanded}
        data-scroll-viewport
        role="group"
        aria-label={label}
        tabIndex={items.length ? 0 : -1}
        onKeyDown={navigate}
        onPointerLeave={() => {
          if (!viewport.current.contains(document.activeElement)) setSelected(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setSelected(null);
        }}
      >
        {items.length ? (
          <ul className="animated-task-list__track">
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <AnimatedTaskItem
                  key={item.id}
                  item={item}
                  index={index}
                  selected={selected === item.id}
                  onSelect={() => setSelected(item.id)}
                  viewport={viewport}
                  reduce={reduce}
                >
                  {renderItem(item, index)}
                </AnimatedTaskItem>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          empty
        )}
      </div>
    </LayoutGroup>
  );
}
