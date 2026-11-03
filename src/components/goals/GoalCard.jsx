import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { motion } from "framer-motion";
import {
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import React from "react";

const timeframeConfig = {
  daily: { label: "Daily", color: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  weekly: { label: "Weekly", color: "bg-primary/10 text-primary border-primary/20" },
  long_term: { label: "Elite", color: "bg-chart-2/10 text-chart-2 border-chart-2/20" },
  boss_fight: {
    label: "⚔️ Boss Fight",
    color: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

export default function GoalCard({ goal, onComplete, onDelete, onEdit, onCopy, index = 0 }) {
  const [copiedId, setCopiedId] = React.useState(null);
  const config = timeframeConfig[goal.timeframe] || timeframeConfig.daily;
  const isCompleted = goal.status === "completed";
  const overdue = !isCompleted && goal.due_date && goal.due_date < format(new Date(), "yyyy-MM-dd");

  const triggerCopyFeedback = () => {
    setCopiedId(true);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: Math.min(index * 0.04, 0.24) }}
      className={cn("goal-card group", isCompleted && "opacity-60 border-border/50")}
    >
      <button
        onClick={() => !isCompleted && onComplete(goal)}
        disabled={isCompleted}
        aria-label={isCompleted ? `${goal.title} completed` : `Complete ${goal.title}`}
        className="-ml-1 -mt-1 p-2 flex-shrink-0 rounded-full"
      >
        {isCompleted ? (
          <CheckCircle2 className="w-5 h-5 text-chart-2" />
        ) : (
          <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p
          className={cn("font-medium text-sm", isCompleted && "line-through text-muted-foreground")}
        >
          {goal.title}
        </p>
        {goal.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{goal.description}</p>
        )}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant="outline" className={cn("text-[10px] px-2 py-0 border", config.color)}>
            {config.label}
          </Badge>
          {goal.xp_reward && (
            <span className="text-[10px] text-accent font-semibold flex items-center gap-0.5">
              <Sparkles className="w-3 h-3" /> +{goal.xp_reward} XP
            </span>
          )}
          {overdue && (
            <span className="text-[9px] font-medium text-chart-4">
              Overdue · a fresh chance today
            </span>
          )}
          {goal.due_date && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <Calendar className="w-3 h-3" /> {format(parseISO(goal.due_date), "MMM d")}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:opacity-40 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex-col sm:flex-row">
        {onEdit && !isCompleted && (
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground hover:text-foreground"
            aria-label={`Edit ${goal.title}`}
            onClick={() => onEdit(goal)}
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
        {onCopy && !isCompleted && (
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground hover:text-primary"
            aria-label={`Copy ${goal.title}`}
            onClick={() => {
              onCopy(goal);
              triggerCopyFeedback();
            }}
          >
            {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-muted-foreground hover:text-destructive"
          aria-label={`Delete ${goal.title}`}
          onClick={() => onDelete?.(goal)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}
