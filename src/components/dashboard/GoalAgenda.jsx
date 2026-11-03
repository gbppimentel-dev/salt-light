import { QuestFeedback } from "@/components/ui/AdventureCelebrations";
import { moveViewport } from "@/lib/viewport";
import db from "@/api/db";
import AnimatedList from "@/components/ui/AnimatedList";
import RubberSegment from "@/components/ui/RubberSegment";
import SpringCheck from "@/components/ui/SpringCheck";
import SwipeRow from "@/components/ui/SwipeRow";
import RpgIcon from "@/components/character/RpgIcon";
import { EQUIPMENT, SKILLS, JOB_TREE } from "@/lib/game-data";
import InlineGoalEditor from "./InlineGoalEditor";
import RewardEquation from "./RewardEquation";
import { goalRewardHistory, previewGoalReward } from "@/lib/goal-rewards";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion } from "framer-motion";
import { format, parseISO } from "date-fns";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Pencil,
  Plus,
  Sun,
  CalendarRange,
  History,
  Infinity,
  SlidersHorizontal,
  Target,
  Trash2,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@/styles/intentions.css";

const tabs = [
  { id: "today", icon: Sun, label: "Today", empty: "No goals scheduled for today." },
  {
    id: "weekly",
    icon: CalendarRange,
    label: "Week",
    empty: "No weekly goals scheduled for this week.",
  },
  {
    id: "earlier",
    icon: History,
    label: "Earlier",
    empty: "No unfinished goals from earlier dates.",
  },
  { id: "anytime", icon: Infinity, label: "Anytime", empty: "No undated goals to work on." },
];
const types = {
  daily: "Daily",
  weekly: "Weekly",
  long_term: "Long Term",
  boss_fight: "Boss Quest",
};

function GoalRow({
  goal,
  character,
  logs,
  onToggle,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  editing,
  completing,
  reopening,
  busy,
  open,
  onOpenChange,
  showDate,
}) {
  const done = goal.status === "completed";
  const lock = useRef(false);
  const [details, setDetails] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const history = useMemo(() => goalRewardHistory(goal, logs), [goal, logs]);
  const earned = done || history.collected;
  const reward = useMemo(
    () => (earned ? history.reward : previewGoalReward(goal, character)),
    [history.reward, earned, goal, character],
  );
  const date = goal.due_date ? parseISO(goal.due_date) : null;
  async function toggle() {
    if (busy || lock.current) return;
    lock.current = true;
    setError("");
    onOpenChange(false);
    try {
      await onToggle(goal, done);
    } catch (failure) {
      setError(failure.message || "Could not save this goal.");
    } finally {
      lock.current = false;
    }
  }
  if (editing)
    return (
      <div className="intention-row" data-goal-id={goal.id} data-editing="true">
        <InlineGoalEditor goal={goal} onSave={onSave} onCancel={onCancel} />
      </div>
    );
  const actions = [
    {
      id: done ? "reopen" : "complete",
      label: done ? "Reopen" : "Complete",
      icon: done ? <Undo2 size={16} /> : <Check size={17} />,
    },
    { id: "edit", label: "Edit", icon: <Pencil size={16} /> },
    { id: "delete", label: "Delete", icon: <Trash2 size={16} /> },
  ];
  return (
    <div
      className="intention-row"
      data-goal-id={goal.id}
      data-completed={done}
      data-editing={editing}
      data-pending={completing || reopening}
    >
      <SwipeRow
        actions={actions}
        label={goal.title}
        open={open}
        onOpenChange={onOpenChange}
        fullSwipe={!done}
        disabled={busy || editing}
        actionWidth={58}
        onAction={(action) => {
          if (action.id === "complete" || action.id === "reopen") return toggle();
          if (action.id === "edit") return onEdit(goal);
          setConfirming(true);
        }}
      >
        {({ railId }) => (
          <div className="intention-row__body">
            <SpringCheck
              checked={reopening ? false : done || completing}
              disabled={busy || editing}
              pending={completing || reopening}
              ariaLabel={done ? `Reopen ${goal.title}` : `Complete ${goal.title}`}
              onChange={toggle}
            />
            <div className="intention-copy">
              <div className="intention-title-line">
                <h3>{goal.title}</h3>
                <span className="intention-kind" data-kind={goal.timeframe}>
                  {types[goal.timeframe] || "Goal"}
                </span>
              </div>
              {goal.description && <p>{goal.description}</p>}
              {showDate && date && !Number.isNaN(date.getTime()) && (
                <time className="intention-due" dateTime={goal.due_date}>
                  <CalendarDays size={10} />
                  {format(
                    date,
                    date.getFullYear() === new Date().getFullYear() ? "MMM d" : "MMM d, yyyy",
                  )}
                </time>
              )}
            </div>
            <div className="intention-source-preview" aria-label="Reward sources">
              <span>{earned ? "Collected With" : "Your Bonuses"}</span>
              <div>
                {reward?.xp.terms.length ? (
                  reward.xp.terms.slice(0, 3).map((term, index) => {
                    const source = [...SKILLS, ...EQUIPMENT, ...JOB_TREE].find(
                      (item) => item.name === term.source,
                    );
                    return (
                      <span key={index}>
                        {source && <RpgIcon src={source.icon} size={22} />}
                        <span>
                          {term.source}
                          <small>
                            +{term.amount}
                            {term.percent ? "%" : ""} XP
                          </small>
                        </span>
                      </span>
                    );
                  })
                ) : (
                  <span className="intention-no-bonus">
                    {date ? format(date, "EEE, MMM d") : "Open Schedule"}
                    <small>{earned ? "Recorded reward receipt" : "Every step counts"}</small>
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="intention-reward-button"
              aria-expanded={details}
              aria-label={`Reward breakdown for ${goal.title}`}
              onClick={() => setDetails(!details)}
            >
              <span>
                <Zap size={12} />
                <strong>{reward?.xp.total ?? "✓"}</strong>
                <small>{reward ? "XP" : "Earned"}</small>
                <ChevronDown size={11} />
              </span>
              <small>
                {earned
                  ? "Already Earned"
                  : reward.xp.total !== reward.xp.base
                    ? `${reward.xp.base} base + ${reward.xp.total - reward.xp.base} bonus`
                    : "Base Reward"}
                {Boolean(reward?.faith.total) && (
                  <>
                    <i>·</i>
                    {reward.faith.total} Faith
                  </>
                )}
              </small>
            </button>
            <button
              type="button"
              className="intention-actions-toggle"
              data-swipe-toggle
              aria-label={`Actions for ${goal.title}`}
              aria-controls={railId}
              aria-expanded={open}
              disabled={busy || editing}
              onClick={() => onOpenChange(!open)}
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>
        )}
      </SwipeRow>
      <div
        className="intention-breakdown-reveal"
        data-open={details}
        aria-hidden={!details}
        inert={details ? undefined : ""}
      >
        <div>
          <div className="intention-breakdown">
            <div className="intention-breakdown-heading">
              <span>{earned ? "Earned Rewards" : "On Completion"}</span>
              <button
                type="button"
                aria-label="Close reward breakdown"
                onClick={() => setDetails(false)}
              >
                <X size={14} />
              </button>
            </div>
            {reward ? (
              <>
                <div
                  className="intention-breakdown-receipts"
                  data-single={!reward.faith.total && !reward.faith.unknown && !reward.sp?.total}
                >
                  <RewardEquation reward={reward.xp} />
                  {reward.faith.unknown ? (
                    <p>No Faith record is available for this older completion.</p>
                  ) : (
                    Boolean(reward.faith.total) && (
                      <RewardEquation
                        reward={reward.faith}
                        unit="Faith"
                        recorded={reward.faith.recorded}
                      />
                    )
                  )}
                  {Boolean(reward.sp?.total) && <RewardEquation reward={reward.sp} unit="SP" />}
                </div>
              </>
            ) : (
              <p>The original reward breakdown was not saved for this older goal.</p>
            )}
            {earned && (
              <p className="intention-retained-note">Reopening reverses this reward receipt.</p>
            )}
          </div>
        </div>
      </div>
      {editing && <InlineGoalEditor goal={goal} onSave={onSave} onCancel={onCancel} />}
      {confirming && (
        <div className="intention-delete-confirm" role="group" aria-label={`Delete ${goal.title}?`}>
          <span className="delete-quest-art">
            <Trash2 size={23} />
          </span>
          <span>
            <strong>Retire This Quest?</strong>
            <small>This goal will leave your board.</small>
          </span>
          <button type="button" onClick={() => setConfirming(false)} disabled={busy}>
            Keep It
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              try {
                await onDelete(goal);
              } catch (failure) {
                setError(failure.message);
                setConfirming(false);
              }
            }}
          >
            Delete
          </button>
        </div>
      )}
      {error && (
        <p className="intention-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function GoalAgenda({
  groups,
  character,
  onComplete,
  onReopen,
  onEdit,
  onDelete,
  completingId,
  reopeningId,
  busy,
}) {
  const [selected, setSelected] = useState("today");
  const [openId, setOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const origin = useRef(null);
  const editingGoal = useRef(null);
  const root = useRef(null);
  const reduce = useReducedMotion();
  const { data: logs = [] } = useQuery({
    queryKey: ["activity_logs"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.ActivityLog.filter({ user_id: user.id });
    },
  });
  const current = tabs.find((tab) => tab.id === selected);
  const items = groups[selected];
  const remaining = items.filter((goal) => goal.status !== "completed").length;
  const completed = items.length - remaining;
  const visible = editingId ? (editingGoal.current ? [editingGoal.current] : []) : items;
  useEffect(() => {
    let first, second;
    if (editingId) {
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          const editor = root.current?.querySelector(".intention-editor");
          if (!editor) return;
          moveViewport(editor, { nearest: true });
        });
      });
    } else if (origin.current) {
      const saved = origin.current;
      origin.current = null;
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          const viewport = root.current?.querySelector(".animated-task-list");
          if (viewport) viewport.scrollTop = saved.list;
          window.scrollTo({ top: saved.page, behavior: reduce ? "instant" : "smooth" });
          root.current
            ?.querySelector(`[data-goal-id="${CSS.escape(saved.id)}"] [data-swipe-toggle]`)
            ?.focus({ preventScroll: true });
        });
      });
    }
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [editingId, reduce]);
  function startEdit(goal) {
    editingGoal.current = goal;
    origin.current = {
      page: window.scrollY,
      list: root.current.querySelector(".animated-task-list").scrollTop,
      id: goal.id,
    };
    setEditingId(goal.id);
    setOpenId(null);
  }
  const segments = tabs.map((tab) => ({
    value: tab.id,
    label: (
      <>
        <tab.icon size={14} />
        <span>{tab.label}</span>
        <b>{groups[tab.id].length}</b>
      </>
    ),
    ariaLabel: `${tab.label}, ${groups[tab.id].length} goals`,
  }));
  async function toggle(goal, done) {
    const result = await (done ? onReopen(goal) : onComplete(goal));
    return result;
  }
  return (
    <section
      ref={root}
      className="agenda-card intentions-board"
      id="today-agenda"
      aria-labelledby="agenda-heading"
    >
      <div className="intention-heading">
        <div className="intention-tally" aria-label={`${remaining} goals left`}>
          <strong>{remaining}</strong>
          <span>To Do</span>
          <i aria-hidden="true" />
        </div>
        <div className="intention-heading-copy">
          <h2 id="agenda-heading">Your Intentions</h2>
          <p>
            {completed ? `${completed} completed · ` : ""}
            {items.length} {items.length === 1 ? "goal" : "goals"} in this view
          </p>
        </div>
        <Link to="/goals?new=1" className="intention-add" aria-label="Create a new goal">
          <span>
            <Plus size={17} />
          </span>
          New Goal
        </Link>
      </div>
      <div className="intention-workspace">
        <div className="intention-toolbar">
          <RubberSegment
            label="Intention views"
            items={segments}
            value={selected}
            onChange={(value) => {
              origin.current = null;
              setSelected(value);
              setOpenId(null);
              setEditingId(null);
            }}
          />
        </div>
        {selected === "earlier" && items.length > 0 && (
          <p className="intention-context">Earlier goals don’t affect today’s progress.</p>
        )}
        {editingId && (
          <div className="intention-editing-context">
            <Pencil size={12} />
            Editing One Goal
            <button type="button" onClick={() => setEditingId(null)}>
              Back to List
            </button>
          </div>
        )}
        <AnimatedList
          key={editingId ? `edit-${editingId}` : selected}
          items={visible}
          label={`${current.label} goals`}
          expanded={Boolean(editingId)}
          renderItem={(goal) => (
            <GoalRow
              goal={goal}
              character={character}
              logs={logs}
              busy={busy}
              completing={completingId === goal.id}
              reopening={reopeningId === goal.id}
              editing={editingId === goal.id}
              onToggle={toggle}
              onEdit={startEdit}
              onSave={async (id, data) => {
                await onEdit(id, data);
                setEditingId(null);
                setFeedback({ kind: "edited", title: data.title });
              }}
              onCancel={() => setEditingId(null)}
              onDelete={async (goalToRemove) => {
                const result = await onDelete(goalToRemove);
                setFeedback({ kind: "deleted", title: goalToRemove.title });
                return result;
              }}
              showDate={selected !== "today"}
              open={openId === goal.id}
              onOpenChange={(open) => setOpenId(open ? goal.id : null)}
            />
          )}
          empty={
            <div className="intention-empty">
              <Target size={26} strokeWidth={1.3} />
              <p>{current.empty}</p>
              <Link to="/goals?new=1" className="text-link">
                <Plus size={14} />
                Add a Goal
              </Link>
            </div>
          }
        />
        {feedback && <QuestFeedback feedback={feedback} onDismiss={() => setFeedback(null)} />}
        <div className="intention-footer">
          <span>
            {groups.total
              ? `${groups.completed} of ${groups.total} scheduled for today completed`
              : "No goals scheduled for today."}
          </span>
          <Link to="/goals">
            All Goals
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
