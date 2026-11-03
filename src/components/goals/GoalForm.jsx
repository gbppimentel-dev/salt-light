import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { XP_REWARDS } from "@/lib/game-data";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { useState } from "react";

export default function GoalForm({
  onSubmit,
  onCancel,
  defaultTimeframe = "daily",
  isSubmitting = false,
}) {
  const today = format(new Date(), "yyyy-MM-dd");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeframe, setTimeframe] = useState(defaultTimeframe);
  const [dueDate, setDueDate] = useState(
    defaultTimeframe === "daily" || defaultTimeframe === "weekly" ? today : "",
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        timeframe,
        due_date: dueDate || null,
        xp_reward: XP_REWARDS[timeframe],
        status: "active",
      });
    } catch {
      return;
    }

    setTitle("");
    setDescription("");
    setTimeframe("daily");
    setDueDate(today);
  };

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      onSubmit={handleSubmit}
      className="paper-panel p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="section-heading">New Goal</h3>
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <Input
        aria-label="Goal title"
        maxLength={160}
        placeholder="What do you want to achieve?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="font-medium"
        autoFocus
      />

      <Textarea
        aria-label="Goal details"
        placeholder="Add details (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="h-20 resize-none"
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-muted-foreground px-1">Type</label>
          <Select
            value={timeframe}
            onValueChange={(value) => {
              setTimeframe(value);

              if (value === "daily" || value === "weekly") {
                setDueDate(today);
              } else {
                setDueDate("");
              }
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily (+{XP_REWARDS.daily} XP)</SelectItem>
              <SelectItem value="weekly">Weekly (+{XP_REWARDS.weekly} XP)</SelectItem>
              <SelectItem value="long_term">Elite Quest (+{XP_REWARDS.long_term} XP)</SelectItem>
              <SelectItem value="boss_fight">Boss Fight (+{XP_REWARDS.boss_fight} XP)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-muted-foreground px-1">
            {timeframe === "daily" ? "Date" : timeframe === "weekly" ? "Week of" : "Due date"}
          </label>
          <Input
            aria-label="Goal due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {(timeframe === "long_term" || timeframe === "boss_fight") && (
            <p className="text-xs text-muted-foreground mt-1">
              Leave the date open, or choose a day to work toward.
            </p>
          )}
        </div>
      </div>

      <Button
        type="submit"
        className="w-full bg-primary hover:bg-primary/90 font-display"
        disabled={!title.trim() || isSubmitting}
      >
        <Plus className="w-4 h-4 mr-2" /> {isSubmitting ? "Saving…" : "Add goal"}
      </Button>
    </motion.form>
  );
}
