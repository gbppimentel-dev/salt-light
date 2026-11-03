import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useState } from "react";

export default function GoalEditModal({ goal, onSave, onClose }) {
  const [title, setTitle] = useState(goal.title || "");
  const [description, setDescription] = useState(goal.description || "");
  const [timeframe, setTimeframe] = useState(goal.timeframe || "daily");
  const [dueDate, setDueDate] = useState(goal.due_date || "");

  const [saving, setSaving] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave(goal.id, {
        title: title.trim(),
        description: description.trim(),
        timeframe,
        due_date: dueDate || null,
        xp_reward: XP_REWARDS[timeframe],
      });
      onClose();
    } catch {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit your intention</DialogTitle>
          <DialogDescription>Adjust the next step to fit your life.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            aria-label="Goal title"
            placeholder="Goal title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="font-medium"
            autoFocus
          />
          <Textarea
            aria-label="Goal details"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-20 resize-none"
          />
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-muted-foreground px-1">Type</label>
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily (+{XP_REWARDS.daily} XP)</SelectItem>
                  <SelectItem value="weekly">Weekly (+{XP_REWARDS.weekly} XP)</SelectItem>
                  <SelectItem value="long_term">
                    Elite Quest (+{XP_REWARDS.long_term} XP)
                  </SelectItem>
                  <SelectItem value="boss_fight">
                    Boss Fight (+{XP_REWARDS.boss_fight} XP)
                  </SelectItem>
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
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 font-display"
              disabled={!title.trim() || saving}
            >
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
