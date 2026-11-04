import { ChevronDown, Compass, Settings2 } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@/styles/account-menu.css";

export default function AccountMenu({ name }) {
  const root = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const closeTimer = useRef(null);
  const pinned = useRef(false);
  const focusIndex = useRef(null);
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  useLayoutEffect(() => {
    if (!open || focusIndex.current === null) return;
    const items = panel.current.querySelectorAll('[role="menuitem"]');
    items[focusIndex.current < 0 ? items.length - 1 : focusIndex.current]?.focus();
    focusIndex.current = null;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!root.current.contains(event.target)) {
        pinned.current = false;
        setOpen(false);
      }
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      pinned.current = false;
      setOpen(false);
      if (root.current.contains(document.activeElement)) trigger.current.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function navigate(event) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (!open) {
      pinned.current = true;
      focusIndex.current = ["ArrowUp", "End"].includes(event.key) ? -1 : 0;
      setOpen(true);
      return;
    }
    const items = [...panel.current.querySelectorAll('[role="menuitem"]:not([disabled])')];
    const current = items.indexOf(document.activeElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : current < 0
            ? event.key === "ArrowUp"
              ? items.length - 1
              : 0
            : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  }

  return (
    <div
      ref={root}
      className="account-menu"
      data-open={open}
      onKeyDown={navigate}
      onPointerEnter={(event) => {
        window.clearTimeout(closeTimer.current);
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        closeTimer.current = window.setTimeout(() => {
          if (!pinned.current && !panel.current?.contains(document.activeElement)) setOpen(false);
        }, 160);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          pinned.current = false;
          setOpen(false);
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="account-trigger"
        aria-label={`Account menu for ${name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={(event) => {
          window.clearTimeout(closeTimer.current);
          if (open && pinned.current) {
            pinned.current = false;
            setOpen(false);
            return;
          }
          pinned.current = true;
          if (event.detail === 0) {
            if (open) panel.current.querySelector('[role="menuitem"]')?.focus();
            else focusIndex.current = 0;
          }
          setOpen(true);
        }}
      >
        <span className="account-avatar" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-name">{name}</span>
        <ChevronDown className="account-chevron" size={13} aria-hidden="true" />
      </button>
      <div
        ref={panel}
        id={menuId}
        className="account-panel"
        role="menu"
        aria-label="Your account"
        aria-hidden={!open}
        inert={open ? undefined : ""}
      >
        <Link
          role="menuitem"
          tabIndex={-1}
          to="/character"
          onClick={() => {
            pinned.current = false;
            setOpen(false);
            trigger.current.focus();
          }}
        >
          <span className="account-option-icon">
            <Compass size={16} />
          </span>
          <span>My Profile</span>
        </Link>
        <Link
          role="menuitem"
          tabIndex={-1}
          to="/settings"
          onClick={() => {
            pinned.current = false;
            setOpen(false);
            trigger.current.focus();
          }}
        >
          <span className="account-option-icon">
            <Settings2 size={16} />
          </span>
          <span>Settings</span>
        </Link>
      </div>
    </div>
  );
}
