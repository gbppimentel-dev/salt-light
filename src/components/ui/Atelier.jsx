import { isValidElement } from "react";
import { LoaderCircle, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";
import RpgIcon from "@/components/character/RpgIcon";

export function ActionButton({ children, pending = false, className = "", icon: Icon, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`atelier-button ${className}`}
      disabled={props.disabled || pending}
      aria-busy={pending || undefined}
    >
      {pending ? (
        <LoaderCircle size={16} className="animate-spin" />
      ) : Icon ? (
        <Icon size={16} />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
export function ChapterIntro({ eyebrow, title, children, actions, number, icon: Icon, art }) {
  const { pathname } = useLocation();
  const artwork =
    art ||
    {
      "/goals": "/rpg/v2/equipment/wooden_sword.png",
      "/devotion": "/rpg/v2/equipment/devotee_rosary.png",
      "/character": "/rpg/v2/jobs/seeker.png",
      "/achievements": "/rpg/v2/achievements/level_50.png",
      "/archive": "/rpg/v2/achievements/goals_100.png",
      "/mail": "/rpg/v2/achievements/story_emmaus.svg",
      "/guide": "/rpg/v2/equipment/truth_lantern.png",
    }[pathname];
  return (
    <header className="chapter-intro" data-page={pathname.slice(1) || "today"}>
      <div className="chapter-copy">
        <p className="atelier-eyebrow">{eyebrow}</p>
        <h1>
          {title}
          <span aria-hidden="true">.</span>
        </h1>
        {children && <p className="chapter-description">{children}</p>}
      </div>
      {actions && <div className="chapter-actions">{actions}</div>}
      {(artwork || Icon) && pathname !== "/settings" && (
        <div className="chapter-badge" aria-hidden="true">
          {artwork ? (
            <RpgIcon src={artwork} size={57} eager />
          ) : (
            <Icon size={30} strokeWidth={1.5} />
          )}
          {number && <b>{number}</b>}
        </div>
      )}
    </header>
  );
}
export function Reveal({ children, className = "", delay = 0, ...props }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      {...props}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.section>
  );
}
export function StatusNote({ children, error = false, onDismiss }) {
  if (!children) return null;
  return (
    <div
      className={`atelier-note${isValidElement(children) ? " atelier-note--rich" : ""}`}
      data-error={error}
      role={error ? "alert" : "status"}
    >
      <div className="atelier-note-content">{children}</div>
      {onDismiss && (
        <button type="button" aria-label="Dismiss message" onClick={onDismiss}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}
export function EmptyChapter({ icon: Icon, title, children, action }) {
  return (
    <div className="empty-chapter">
      {Icon && (
        <div>
          <Icon size={35} strokeWidth={1} />
          <i aria-hidden="true" />
        </div>
      )}
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
