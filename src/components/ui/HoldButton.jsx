import { useEffect, useRef } from "react";
import { LoaderCircle, ShieldAlert } from "lucide-react";

export default function HoldButton({
  onCommit,
  disabled,
  pending,
  label = "Hold to Delete Account",
  duration = 2200,
}) {
  const root = useRef(null),
    timer = useRef(null),
    frame = useRef(null),
    held = useRef(false),
    start = useRef(0);
  function cancel() {
    held.current = false;
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    root.current?.style.setProperty("--hold", "0%");
    root.current?.removeAttribute("data-held");
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );
  useEffect(() => {
    if (disabled || pending) cancel();
  }, [disabled, pending]);
  function begin() {
    if (disabled || pending || held.current) return;
    held.current = true;
    start.current = performance.now();
    root.current.setAttribute("data-held", "");
    const tick = (now) => {
      if (!held.current) return;
      root.current?.style.setProperty(
        "--hold",
        `${Math.min(100, ((now - start.current) / duration) * 100)}%`,
      );
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    timer.current = setTimeout(() => {
      cancel();
      onCommit();
    }, duration);
  }
  return (
    <button
      ref={root}
      type="button"
      className="hold-delete-button"
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      aria-label={`${label}. Hold for ${duration / 1000} seconds.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        begin();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onBlur={cancel}
      onKeyDown={(event) => {
        if (![" ", "Enter"].includes(event.key)) return;
        event.preventDefault();
        if (!event.repeat) begin();
      }}
      onKeyUp={(event) => {
        if ([" ", "Enter"].includes(event.key)) cancel();
      }}
    >
      <span aria-hidden="true" />
      {pending ? <LoaderCircle size={16} className="animate-spin" /> : <ShieldAlert size={16} />}
      <strong>{label}</strong>
    </button>
  );
}
