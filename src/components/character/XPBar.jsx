import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import React from "react";

export default function XPBar({ currentXP, neededXP, level, showLevel = true }) {
  const pct = neededXP > 0 ? Math.min(100, Math.max(0, (currentXP / neededXP) * 100)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-display font-semibold text-primary flex items-center gap-1">
          {showLevel ? (
            <>
              <Sparkles className="w-3 h-3" /> Level {level}
            </>
          ) : (
            "Experience"
          )}
        </span>
        <span className="text-muted-foreground">
          {currentXP} / {neededXP} XP
        </span>
      </div>
      <div
        className="h-2 bg-secondary rounded-full overflow-hidden relative"
        role="progressbar"
        aria-label="Experience toward next level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${currentXP} of ${neededXP} XP`}
      >
        <motion.div
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-primary to-accent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: pct / 100 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full" />
      </div>
    </div>
  );
}
