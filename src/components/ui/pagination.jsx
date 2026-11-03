import { useRef } from "react";
import { moveViewport } from "@/lib/viewport";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import "@/styles/pagination.css";

export default function Pagination({ page, pages, onChange, label = "Pages", scrollTarget }) {
  const count = Math.max(1, pages);
  const current = Math.min(Math.max(0, page), count - 1);
  const slots = [...new Set([0, current - 1, current, current + 1, count - 1])]
    .filter((n) => n >= 0 && n < count)
    .sort((a, b) => a - b);
  const moving = useRef(false);
  if (count === 1) return null;
  async function go(next) {
    if (next === current || moving.current) return;
    moving.current = true;
    try {
      if (scrollTarget) await moveViewport(document.querySelector(scrollTarget));
      await onChange(next);
    } finally {
      moving.current = false;
    }
  }
  return (
    <nav className="folio-pagination" aria-label={label}>
      <button type="button" aria-label="First page" disabled={!current} onClick={() => go(0)}>
        <ChevronsLeft size={16} />
      </button>
      <button
        type="button"
        aria-label="Previous page"
        disabled={!current}
        onClick={() => go(current - 1)}
      >
        <ChevronLeft size={16} />
      </button>
      <span className="sr-only" aria-live="polite">
        Page {current + 1} of {count}
      </span>
      <div>
        {slots.map((slot, index) => (
          <span key={slot} data-distance={Math.abs(slot - current)}>
            {index > 0 && slot - slots[index - 1] > 1 && <i aria-hidden="true">…</i>}
            <button
              type="button"
              aria-label={`Page ${slot + 1}`}
              aria-current={slot === current ? "page" : undefined}
              onClick={() => go(slot)}
            >
              {slot + 1}
              {slot === current && <small className="folio-page-total">/ {count}</small>}
            </button>
          </span>
        ))}
      </div>
      <button
        type="button"
        aria-label="Next page"
        disabled={current === count - 1}
        onClick={() => go(current + 1)}
      >
        <ChevronRight size={16} />
      </button>
      <button
        type="button"
        aria-label="Last page"
        disabled={current === count - 1}
        onClick={() => go(count - 1)}
      >
        <ChevronsRight size={16} />
      </button>
    </nav>
  );
}
