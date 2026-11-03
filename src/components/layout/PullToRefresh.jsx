import { RefreshCw, ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function PullToRefresh({ children, onRefresh }) {
  const container = useRef(null);
  const gesture = useRef({ start: null, distance: 0, refreshing: false });
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const element = container.current;
    const state = gesture.current;
    function start(event) {
      if (
        window.scrollY > 0 ||
        state.refreshing ||
        event.touches.length !== 1 ||
        event.target.closest(
          "input, textarea, select, button, a, [data-swipe-row], [data-scroll-viewport], [role='radiogroup']",
        )
      )
        return;
      state.start = event.touches[0].clientY;
    }
    function move(event) {
      if (state.start === null || window.scrollY > 0) return;
      const next = Math.min(85, Math.max(0, (event.touches[0].clientY - state.start) * 0.45));
      if (next > 8 && event.cancelable) event.preventDefault();
      state.distance = next;
      setDistance(next);
    }
    async function end() {
      const shouldRefresh = state.start !== null && state.distance >= 60;
      state.start = null;
      state.distance = 0;
      setDistance(0);
      if (!shouldRefresh || !onRefresh) return;
      state.refreshing = true;
      setRefreshing(true);
      try {
        await onRefresh();
      } catch {
        toast.error("Could not refresh. Check your connection and try again.");
      } finally {
        state.refreshing = false;
        setRefreshing(false);
      }
    }
    element.addEventListener("touchstart", start, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", end);
    element.addEventListener("touchcancel", end);
    return () => {
      element.removeEventListener("touchstart", start);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", end);
    };
  }, [onRefresh]);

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
