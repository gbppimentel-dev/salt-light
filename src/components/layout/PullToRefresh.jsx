import { RefreshCw, ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function PullToRefresh({ children, onRefresh }) {
  const container = useRef(null);
  const gesture = useRef({ start: null, distance: 0, refreshing: false });
  const refreshCallback = useRef(onRefresh);
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    refreshCallback.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const element = container.current;
    const state = gesture.current;
    let active = true;
    function cancel() {
      state.start = null;
      state.distance = 0;
      setDistance(0);
    }
    function start(event) {
      cancel();
      if (
        !refreshCallback.current ||
        window.scrollY > 0 ||
        state.refreshing ||
        event.touches.length !== 1 ||
        event.target.closest(
          "input, textarea, select, button, a, [contenteditable], [data-swipe-row], [data-scroll-viewport], [role='radiogroup'], [role='dialog']",
        )
      )
        return;
      state.start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }
    function move(event) {
      if (state.start === null) return;
      if (window.scrollY > 0 || event.touches.length !== 1) {
        cancel();
        return;
      }
      const x = Math.abs(event.touches[0].clientX - state.start.x);
      const y = event.touches[0].clientY - state.start.y;
      if (y < -8 || (x > 10 && x > Math.abs(y))) {
        cancel();
        return;
      }
      const next = Math.min(85, Math.max(0, y * 0.45));
      if (next > 8 && event.cancelable) event.preventDefault();
      state.distance = next;
      setDistance(next);
    }
    async function end(event) {
      const shouldRefresh =
        state.start !== null && state.distance >= 60 && event.touches.length === 0;
      cancel();
      if (!shouldRefresh || !refreshCallback.current) return;
      state.refreshing = true;
      setRefreshing(true);
      try {
        await refreshCallback.current();
      } catch {
        if (active) toast.error("Could not refresh. Check your connection and try again.");
      } finally {
        state.refreshing = false;
        if (active) setRefreshing(false);
      }
    }
    element.addEventListener("touchstart", start, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", end);
    element.addEventListener("touchcancel", cancel);
    return () => {
      active = false;
      state.start = null;
      state.distance = 0;
      element.removeEventListener("touchstart", start);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", cancel);
    };
  }, []);

  return (
    <div ref={container}>
      <div
        role="status"
        aria-live="polite"
        className="overflow-hidden flex items-center justify-center text-primary gap-2 text-xs transition-[height]"
        style={{ height: refreshing ? 44 : distance }}
      >
        {refreshing ? (
          <>
            <RefreshCw size={16} className="animate-spin" /> Refreshing your journey…
          </>
        ) : distance > 8 ? (
          <>
            <ArrowDown size={16} />
            {distance >= 60 ? "Release to refresh" : "Pull to refresh"}
          </>
        ) : null}
      </div>
      {children}
    </div>
  );
}
