import { useEffect, useId, useRef, useState } from "react";
import {
  CalendarDays,
  CalendarRange,
  Sun,
  Flag,
  Swords,
  Copy,
  Pencil,
  Trash2,
  Undo2,
  Zap,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import SpringCheck from "@/components/ui/SpringCheck";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import DatePicker from "@/components/ui/DatePicker";
import GoalComposer from "./GoalComposer";
import RewardEquation from "@/components/dashboard/RewardEquation";
import { goalRewardHistory, previewGoalReward } from "@/lib/goal-rewards";
import { copyDates, GOAL_SCOPES } from "@/lib/planner";
import { moveViewport } from "@/lib/viewport";
import "@/styles/planner-task.css";

export default function PlannerTask({
  goal,
  character,
  logs = [],
  onToggle,
  onEdit,
  onDelete,
  onCopy,
  selectionMode = false,
  selected = false,
  onSelect,
  busy = false,
  index = 0,
}) {
  const [pane, setPane] = useState(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const [customDate, setCustomDate] = useState("");
  const paneId = useId();
  const trigger = useRef(null),
    restoreFocus = useRef(false);
  useEffect(() => {
    if (pane || !restoreFocus.current) return;
    restoreFocus.current = false;
    const frame = requestAnimationFrame(() => {
      if (!trigger.current?.isConnected) return;
      trigger.current.focus({ preventScroll: true });
      moveViewport(trigger.current.closest(".planner-task-main"), { nearest: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pane]);
  function closePane() {
    restoreFocus.current = true;
    setPane(null);
  }
  function togglePane(next, event) {
    if (pane === next) return closePane();
    trigger.current = event.currentTarget;
    setPane(next);
  }
  const done = goal.status === "completed";
  const history = goalRewardHistory(goal, logs);
  const reward = done || history.collected ? history.reward : previewGoalReward(goal, character);
  async function run(action, close = true) {
    if (pending || busy) return;
    setPending(true);
    setError("");
    try {
      const result = await action();
      if (close && pane) closePane();
      return result;
    } catch (failure) {
      setError(failure.message || "Could not save that change.");
      throw failure;
    } finally {
      setPending(false);
    }
  }
  const ScopeIcon =
    { daily: Sun, weekly: CalendarRange, long_term: Flag, boss_fight: Swords }[goal.timeframe] ||
    Flag;
  const scope = GOAL_SCOPES.find((item) => item.id === goal.timeframe);
  return (
    <article
      className="planner-task"
      data-scope={goal.timeframe}
      data-completed={done}
      data-selected={selected}
      data-goal-id={goal.id}
      style={{ "--task-order": Math.min(index, 7) }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || !pane || pending || busy) return;
        event.preventDefault();
        event.stopPropagation();
        closePane();
      }}
    >
      <div className="planner-task-main">
        <SpringCheck
          checked={selectionMode ? selected : done}
          disabled={busy || pending}
          pending={pending}
          ariaLabel={
            selectionMode ? `Select ${goal.title}` : `${done ? "Reopen" : "Complete"} ${goal.title}`
          }
          onChange={() =>
            selectionMode ? onSelect(goal.id) : run(() => onToggle(goal)).catch(() => {})
          }
        />
        <div className="planner-task-copy">
          <span className="planner-task-kind">
            <ScopeIcon size={11} />
            {scope?.label || "Goal"}
            {goal.due_date && (
              <>
                <i /> <CalendarDays size={10} />
                {format(parseISO(goal.due_date), "MMM d")}
              </>
            )}
          </span>
          <h3>{goal.title}</h3>
          {goal.description && <p>{goal.description}</p>}
        </div>
        <button
          type="button"
          className="planner-task-reward"
          aria-label={`Rewards for ${goal.title}`}
          aria-expanded={pane === "reward"}
          aria-controls={`${paneId}-reward`}
          onClick={(event) => togglePane("reward", event)}
        >
          <span>
            <Zap size={12} />
            <strong>{reward?.xp.total ?? "✓"}</strong>
            {reward ? "XP" : "Earned"}
          </span>
          {Boolean(reward?.faith.total) && <small>{reward.faith.total} Faith</small>}
        </button>
        <div className="planner-task-actions">
          {done ? (
            <button
              aria-label={`Reopen goal: ${goal.title}`}
              disabled={pending || busy}
              onClick={() => run(() => onToggle(goal)).catch(() => {})}
            >
              <Undo2 size={15} />
            </button>
          ) : (
            <button
              aria-label={`Edit ${goal.title}`}
              aria-expanded={pane === "edit"}
              aria-controls={`${paneId}-edit`}
              disabled={pending || busy}
              onClick={(event) => togglePane("edit", event)}
            >
              <Pencil size={15} />
            </button>
          )}
          <button
            aria-label={`Copy ${goal.title}`}
            aria-expanded={pane === "copy"}
            aria-controls={`${paneId}-copy`}
            disabled={pending || busy}
            onClick={(event) => togglePane("copy", event)}
          >
            <Copy size={15} />
          </button>
          <button
            aria-label={`Delete ${goal.title}`}
            aria-expanded={pane === "delete"}
            aria-controls={`${paneId}-delete`}
            disabled={pending || busy}
            onClick={(event) => togglePane("delete", event)}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      {pane === "edit" && (
        <GoalComposer
          id={`${paneId}-edit`}
          goal={goal}
          character={character}
          onCancel={closePane}
          onSave={(data) => run(() => onEdit(goal.id, data))}
        />
      )}
      {pane === "reward" && (
        <div id={`${paneId}-reward`} className="planner-receipt">
          {reward ? (
            <>
              <RewardEquation reward={reward.xp} />
              {!reward.faith.unknown && <RewardEquation reward={reward.faith} unit="Faith" />}
              {Boolean(reward.sp?.total) && <RewardEquation reward={reward.sp} unit="SP" />}
            </>
          ) : (
            <p>The original reward receipt is unavailable for this older goal.</p>
          )}
          {(done || history.collected) && <p>Reopening reverses these recorded rewards.</p>}
        </div>
      )}
      {pane === "copy" && (
        <div id={`${paneId}-copy`} className="planner-copy-drawer">
          <div>
            <Copy size={15} />
            <strong>Carry It Forward</strong>
            <span>Existing copies on the same date are skipped.</span>
          </div>
          <div>
            {[
              ["tomorrow", "Tomorrow"],
              ["rest-of-week", "Rest of Week"],
              ["next-week", "Next Week · Mon–Fri"],
            ].map(([preset, label]) => (
              <ActionButton
                key={preset}
                className="quiet"
                disabled={pending || busy || !copyDates(preset).length}
                onClick={() => run(() => onCopy(goal, copyDates(preset))).catch(() => {})}
              >
                {label}
              </ActionButton>
            ))}
            <DatePicker value={customDate} onChange={setCustomDate} label="Custom copy date" />
            <ActionButton
              icon={Copy}
              disabled={!customDate || pending || busy}
              onClick={() => run(() => onCopy(goal, [customDate])).catch(() => {})}
            >
              Copy
            </ActionButton>
          </div>
        </div>
      )}
      {pane === "delete" && (
        <div id={`${paneId}-delete`} className="planner-delete">
          <Trash2 size={15} />
          <p>Delete “{goal.title}”? Earned progression is kept.</p>
          <ActionButton className="quiet" onClick={closePane} disabled={pending}>
            Keep It
          </ActionButton>
          <ActionButton
            className="danger"
            pending={pending}
            onClick={() => run(() => onDelete(goal)).catch(() => {})}
          >
            Delete
          </ActionButton>
        </div>
      )}
      <StatusNote error onDismiss={() => setError("")}>
        {error}
      </StatusNote>
    </article>
  );
}
