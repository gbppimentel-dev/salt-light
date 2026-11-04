import { useEffect, useRef, useState } from "react";
import { CalendarRange, Check, Flag, Sun, Swords, X, Zap } from "lucide-react";
import DatePicker from "@/components/ui/DatePicker";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import { XP_REWARDS } from "@/lib/game-data";
import { previewGoalReward } from "@/lib/goal-rewards";
import { format } from "date-fns";
const scopeIcons = { daily: Sun, weekly: CalendarRange, long_term: Flag, boss_fight: Swords };
const names = {
  daily: "Daily",
  weekly: "Weekly",
  long_term: "Long Term",
  boss_fight: "Boss Quest",
};

export default function GoalComposer({
  id = undefined,
  goal,
  character,
  onSave,
  onCancel,
  defaultDate,
  defaultScope = "daily",
}) {
  const [title, setTitle] = useState(goal?.title || "");
  const [description, setDescription] = useState(goal?.description || "");
  const [timeframe, setTimeframe] = useState(goal?.timeframe || defaultScope);
  const [date, setDate] = useState(
    goal?.due_date ?? defaultDate ?? format(new Date(), "yyyy-MM-dd"),
  );
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false),
    root = useRef(null),
    input = useRef(null);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    const timer = setTimeout(
      () =>
        root.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "instant"
            : "smooth",
          block: "nearest",
        }),
      80,
    );
    return () => clearTimeout(timer);
  }, []);
  const base = timeframe === goal?.timeframe ? goal.xp_reward : XP_REWARDS[timeframe];
  const reward = previewGoalReward({ timeframe, xp_reward: base, due_date: date }, character);
  return (
    <form
      id={id}
      noValidate
      ref={root}
      className="goal-composer"
      aria-label={goal ? `Edit ${goal.title}` : "New Goal"}
      onSubmit={async (event) => {
        event.preventDefault();
        if (lock.current || !title.trim()) return;
        lock.current = true;
        setPending(true);
        setError("");
        try {
          await onSave({
            title: title.trim(),
            description: description.trim(),
            timeframe,
            due_date: date || null,
            xp_reward: base,
            status: goal?.status || "active",
          });
        } catch (failure) {
          setError(failure.message || "Could not save this goal.");
        } finally {
          lock.current = false;
          setPending(false);
        }
      }}
    >
      <div className="composer-heading">
        <span>{goal ? "Refine Your Intention" : "A Fresh Intention"}</span>
        <button type="button" onClick={onCancel} aria-label="Close goal editor" disabled={pending}>
          <X size={17} />
        </button>
      </div>
      <label className="folio-field">
        What Are You Working Toward?
        <input
          ref={input}
          aria-label="Goal title"
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Give your next step a name"
          required
          disabled={pending}
        />
      </label>
      <label className="folio-field">
        A Little More Detail
        <textarea
          aria-label="Goal details"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What would a meaningful finish look like?"
          disabled={pending}
        />
      </label>
      <div className="composer-scopes" role="group" aria-label="Goal type">
        {Object.entries(names).map(([scope, name]) => {
          const Icon = scopeIcons[scope];
          return (
            <button
              key={scope}
              type="button"
              aria-pressed={timeframe === scope}
              onClick={() => setTimeframe(scope)}
              disabled={pending}
            >
              <Icon size={16} />
              <span>
                {name}
                <small>{XP_REWARDS[scope]} Base XP</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="composer-bottom">
        <div className="folio-field">
          <span>When</span>
          <DatePicker value={date} onChange={setDate} label="Goal date" disabled={pending} />
        </div>
        <div className="composer-reward">
          <Zap size={15} />
          <strong>{reward.xp.total}</strong> XP{" "}
          <small>
            {base} base + {reward.xp.total - base} bonus
            {reward.faith.total ? ` · ${reward.faith.total} Faith` : ""}
          </small>
        </div>
      </div>
      <StatusNote error>{error}</StatusNote>
      <div className="composer-footer">
        <ActionButton className="quiet" onClick={onCancel} disabled={pending}>
          Cancel
        </ActionButton>
        <ActionButton type="submit" icon={Check} pending={pending} disabled={!title.trim()}>
          {goal ? "Save Changes" : "Plant This Goal"}
        </ActionButton>
      </div>
    </form>
  );
}
