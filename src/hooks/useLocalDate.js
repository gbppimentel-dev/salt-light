import { getNextLocalMidnight } from "@/lib/daily-messages";
import { useEffect, useState } from "react";

export default function useLocalDate() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    let timer;
    function refresh() {
      const now = new Date();
      setToday(now);
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, getNextLocalMidnight(now).getTime() - now.getTime() + 50);
    }
    function onVisible() {
      if (!document.hidden) refresh();
    }
    refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return today;
}
