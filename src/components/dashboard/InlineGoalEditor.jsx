import ChoiceSelect from "@/components/ui/ChoiceSelect";
import DatePicker from "@/components/ui/DatePicker";
import { XP_REWARDS } from "@/lib/game-data";
import { Check, LoaderCircle, X, Swords, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function InlineGoalEditor({ goal, onSave, onCancel }) {
  const [title, setTitle] = useState(goal.title || "");
  const [description, setDescription] = useState(goal.description || "");
  const [timeframe, setTimeframe] = useState(goal.timeframe || "daily");
  const [date, setDate] = useState(goal.due_date || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);
  const lock = useRef(false);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (!title.trim() || lock.current) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(goal.id, {
        title: title.trim(),
        description: description.trim(),
        timeframe,
        due_date: date || null,
        xp_reward: timeframe === goal.timeframe ? goal.xp_reward : XP_REWARDS[timeframe],
      });
    } catch (failure) {
      setError(failure.message || "Could not save this goal.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  return (
    <form
      noValidate
      className="intention-editor"
      onSubmit={submit}
      aria-label={`Edit ${goal.title}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !saving) {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div className="intention-editor-heading">
        <span className="editor-quest-crest">
          <Swords size={22} />
          <span>
            <small>QUEST WORKSHOP</small>
            <strong>Give It a New Shape</strong>
          </span>
        </span>
        <button type="button" aria-label="Cancel editing" onClick={onCancel} disabled={saving}>
          <X size={17} />
        </button>
      </div>
      <fieldset disabled={saving}>
        <label>
          Goal
          <input
            ref={input}
            aria-label="Goal title"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Details
          <textarea
            aria-label="Goal details"
            value={description}
            rows={2}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="intention-editor-fields">
          <label>
            Schedule
            <ChoiceSelect
              aria-label="Goal schedule"
              value={timeframe}
              onChange={(event) => setTimeframe(event.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="long_term">Long Term</option>
              <option value="boss_fight">Boss Quest</option>
            </ChoiceSelect>
          </label>
          <label>
            Date
            <DatePicker value={date} onChange={setDate} label="Goal due date" disabled={saving} />
          </label>
        </div>
      </fieldset>
      {error && (
        <p className="intention-error" role="alert">
          {error}
        </p>
      )}
      <div className="intention-editor-footer">
        <span>
          <Zap size={14} />
          {timeframe === goal.timeframe ? goal.xp_reward || 15 : XP_REWARDS[timeframe]} base XP{" "}
          <small>+ your active bonuses</small>
        </span>
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" disabled={saving || !title.trim()}>
          {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}
          Save Goal
        </button>
      </div>
    </form>
  );
}
