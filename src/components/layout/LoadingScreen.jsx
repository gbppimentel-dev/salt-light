import SaltLightMark from "@/components/landing/SaltLightMark";
import { dismissLoadingScreen } from "@/lib/landing-startup";
import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

export default function LoadingScreen({
  label = "Loading Salt and Light",
  containerRef,
  exiting = false,
  onExited,
}) {
  const reducedMotion = useReducedMotion();
  const root = useRef(null);
  const loaderRef = containerRef || root;

  useEffect(() => {
    if (!exiting) return;
    return dismissLoadingScreen(loaderRef.current, onExited, Boolean(reducedMotion));
  }, [exiting, loaderRef, onExited, reducedMotion]);

  return (
    <div ref={loaderRef} className="landing-loader" role="status" aria-label={label}>
      <div className="landing-loader-brand">
        <span className="landing-loader-symbol">
          <SaltLightMark />
        </span>
        <span className="landing-loader-name">
          salt <i>&</i> light
        </span>
      </div>
      <span className="landing-loader-line" />
    </div>
  );
}
