import { AnimatePresence, motion } from "framer-motion";
import { getDailyQuoteParts } from "@/lib/daily-messages";

export default function DailyMessage({ message, reducedMotion, className = "" }) {
  const { prefix, ending } = getDailyQuoteParts(message.text);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.blockquote
        key={message.id}
        className={`landing-daily-quote ${className}`.trim()}
        data-scripture={message.work === "World English Bible" || undefined}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -3 }}
        transition={{ duration: reducedMotion ? 0 : 0.35 }}
      >
        <p>
          {prefix}
          <span className="landing-quote-ending">{ending}</span>
        </p>
        <cite>
          <a href={message.source} target="_blank" rel="noopener noreferrer" title={message.work}>
            {message.attribution.replace(/\s*·\s*WEB$/, "")}
          </a>
        </cite>
      </motion.blockquote>
    </AnimatePresence>
  );
}
