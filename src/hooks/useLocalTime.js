import { useEffect, useState } from "react";

export default function useLocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    function update() {
      window.clearTimeout(timer);
      setNow(new Date());
      if (!document.hidden) timer = window.setTimeout(update, 60_000 - (Date.now() % 60_000) + 20);
    }
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, []);
  return now;
}
