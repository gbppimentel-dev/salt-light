// Adapted from React Bits SpringCheck, using the app's existing motion and icon system.
import { motion, useReducedMotion } from "framer-motion";
import "@/styles/task-interactions.css";

export default function SpringCheck({
  checked,
  onChange,
  disabled = false,
  pending = false,
  ariaLabel,
}) {
  const reduce = useReducedMotion();
  const spring = reduce ? { duration: 0 } : { type: "spring", stiffness: 470, damping: 25 };
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-busy={pending || undefined}
      disabled={disabled}
      className="spring-check"
      onClick={() => onChange(!checked)}
      whileTap={reduce || disabled ? undefined : { scale: 0.92 }}
    >
      <span className="spring-check__box" aria-hidden="true">
        <span className="spring-check__ring" />
        <motion.span
          className="spring-check__fill"
          initial={false}
          animate={{ scale: checked ? 1 : 0 }}
          transition={spring}
        />
        <svg viewBox="0 0 24 24" className="spring-check__tick" fill="none">
          <motion.path
            d="m5 12 4.5 4.5L19 7"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.25, delay: checked ? 0.08 : 0 }}
          />
        </svg>
      </span>
    </motion.button>
  );
}
