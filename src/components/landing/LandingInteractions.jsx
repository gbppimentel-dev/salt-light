import { startLandingEffects } from "@/lib/landing-effects";
import { useEffect, useRef } from "react";

export default function LandingInteractions({ reducedMotion }) {
  const root = useRef(null);

  useEffect(() => {
    if (!reducedMotion) return startLandingEffects(root.current);
  }, [reducedMotion]);

  return (
    <div className="landing-interactions" ref={root} aria-hidden="true">
      <div className="landing-cursor-ring" />
      {Array.from({ length: 4 }, (_, burst) => (
        <div className="landing-click" key={burst}>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      ))}
    </div>
  );
}
