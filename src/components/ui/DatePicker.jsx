import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { createPortal } from "react-dom";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  setMonth,
  setYear,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useId, useRef, useState } from "react";

export function CalendarGrid({
  value,
  onChange,
  markers = {},
  maxDate,
  label = "Calendar",
  month: controlledMonth,
  onMonthChange,
}) {
  const [innerMonth, setInnerMonth] = useState(value ? parseISO(value) : new Date());
  const month = controlledMonth || innerMonth;
  const changeMonth = onMonthChange || setInnerMonth;
  useEffect(() => {
    if (value && !controlledMonth) setInnerMonth(parseISO(value));
  }, [value, controlledMonth]);
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const today = format(new Date(), "yyyy-MM-dd");
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 31 }, (_, index) => thisYear - 20 + index);
  if (!years.includes(month.getFullYear())) years.push(month.getFullYear());
  return (
    <div className="custom-calendar" aria-label={label}>
      <div className="calendar-month">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => changeMonth(addMonths(month, -1))}
        >
          <ChevronLeft size={16} />
        </button>
        <div className="calendar-period">
          <ChoiceSelect
            aria-label="Calendar month"
            value={month.getMonth()}
            onChange={(event) =>
              changeMonth(setMonth(startOfMonth(month), Number(event.target.value)))
            }
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index} value={index}>
                {format(new Date(2020, index, 1), "MMMM")}
              </option>
            ))}
          </ChoiceSelect>
          <ChoiceSelect
            aria-label="Calendar year"
            value={month.getFullYear()}
            onChange={(event) =>
              changeMonth(setYear(startOfMonth(month), Number(event.target.value)))
            }
          >
            {years
              .sort((a, b) => a - b)
              .map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
          </ChoiceSelect>
        </div>
        <button
          type="button"
          aria-label="Next month"
          disabled={Boolean(
            maxDate && format(startOfMonth(addMonths(month, 1)), "yyyy-MM-dd") > maxDate,
          )}
          onClick={() => changeMonth(addMonths(month, 1))}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {["M", "T", "W", "T", "F", "S", "S"].map((name, i) => (
          <span key={i}>{name}</span>
        ))}
      </div>
      <div className="calendar-days" role="group" aria-label="Choose a date">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          return (
            <button
              key={key}
              type="button"
              data-date={key}
              data-outside={!isSameMonth(day, month)}
              data-today={key === today}
              data-selected={key === value}
              data-marked={Boolean(markers[key])}
              disabled={Boolean(maxDate && key > maxDate)}
              aria-label={`${format(day, "EEEE, MMMM d, yyyy")}${markers[key] ? `, ${markers[key]} entries` : ""}`}
              aria-pressed={key === value}
              onClick={() => onChange(key)}
              onKeyDown={(event) => {
                const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
                  event.key
                ];
                if (!offset) return;
                event.preventDefault();
                const next = addDays(day, offset),
                  date = format(next, "yyyy-MM-dd");
                if (maxDate && date > maxDate) return;
                if (!isSameMonth(next, month)) changeMonth(next);
                const grid = event.currentTarget.parentElement;
                requestAnimationFrame(() => grid?.querySelector(`[data-date="${date}"]`)?.focus());
              }}
            >
              <span>{format(day, "d")}</span>
              {markers[key] ? <i>{Number(markers[key]) > 1 ? markers[key] : ""}</i> : <i />}
            </button>
          );
        })}
      </div>
      <div className="calendar-shortcuts">
        <button
          type="button"
          onClick={() => {
            changeMonth(new Date());
            onChange(today);
          }}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => {
            const next = addDays(new Date(), 1);
            changeMonth(next);
            onChange(format(next, "yyyy-MM-dd"));
          }}
          disabled={Boolean(maxDate && today >= maxDate)}
        >
          Tomorrow
        </button>
      </div>
    </div>
  );
}

export default function DatePicker({
  value,
  onChange,
  label = "Choose a date",
  optional = true,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const root = useRef(null),
    panel = useRef(null),
    trigger = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!open) return;
    let frame;
    function place() {
      const bounds = trigger.current.getBoundingClientRect(),
        height = panel.current?.offsetHeight || 340,
        width = Math.min(290, window.innerWidth - 32);
      setPosition({
        left: Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12)),
        top: Math.max(
          12,
          bounds.bottom + height + 10 > window.innerHeight
            ? bounds.top - height - 7
            : bounds.bottom + 7,
        ),
      });
    }
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    place();
    panel.current
      ?.querySelector('[data-selected="true"], [data-today="true"], .calendar-days button')
      ?.focus({ preventScroll: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.target.closest("[data-choice-menu]")) return;
      if (!root.current?.contains(event.target) && !panel.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  function choose(date) {
    onChange(date);
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }
  return (
    <div
      className="date-picker"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
          trigger.current.focus({ preventScroll: true });
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="date-picker-trigger"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={15} />
        <span>{value ? format(parseISO(value), "EEE, MMM d, yyyy") : "Anytime"}</span>
      </button>
      {open &&
        createPortal(
          <div
            ref={panel}
            id={id}
            className="date-picker-panel"
            style={{ position: "fixed", top: position.top, left: position.left, zIndex: 150 }}
            role="dialog"
            aria-modal="false"
            aria-label={label}
          >
            <CalendarGrid value={value} onChange={choose} />
            {optional && (
              <button type="button" className="calendar-clear" onClick={() => choose("")}>
                <X size={13} />
                Leave Date Open
              </button>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
