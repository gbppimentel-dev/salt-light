import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useEffect, useRef } from "react";

export default function AnimatedNumber({ value, delay = 0, className = "" }) {
  const element = useRef(null);
  const visible = useInView(element, { once: true, margin: "0px 0px -24px 0px" });
  const reducedMotion = useReducedMotion();
  const number = useMotionValue(0);
  const formatted = useTransform(number, (latest) => Math.round(latest).toLocaleString());

  useEffect(() => {
    if (reducedMotion) {
      number.set(value);
      return;
    }
    if (!visible) return;
    const controls = animate(number, value, { duration: 1.15, delay, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [value, visible, reducedMotion, number, delay]);

  return (
    <span
      ref={element}
      className={`animated-number relative inline-grid tabular-nums ${className}`}
    >
      <span className="sr-only">{value.toLocaleString()}</span>
      <span aria-hidden="true" className="invisible select-none">
        {value.toLocaleString()}
      </span>
      <motion.span aria-hidden="true" className="absolute inset-0 text-right">
        {formatted}
      </motion.span>
    </span>
  );
}
