import QuestStats from "@/components/ui/QuestStats";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CalendarRange,
  Check,
  CheckSquare,
  Flag,
  Layers,
  List,
  Plus,
  Search,
  Sprout,
  Sun,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import { format } from "date-fns";
import db from "@/api/db";
import { useQuery } from "@tanstack/react-query";
import { useCharacter } from "@/hooks/useCharacter";
import { useGoals } from "@/hooks/useGoals";
import CharacterSetup from "@/components/character/CharacterSetup";
import GoalComposer from "@/components/goals/GoalComposer";
import PlannerTask from "@/components/goals/PlannerTask";
import QuickPresets from "@/components/goals/QuickPresets";
import {
  ActionButton,
  ChapterIntro,
  EmptyChapter,
  Reveal,
  StatusNote,
} from "@/components/ui/Atelier";
import { CalendarGrid } from "@/components/ui/DatePicker";
import Pagination from "@/components/ui/pagination";
import { copyDates, GOAL_SCOPES } from "@/lib/planner";
import { XP_REWARDS } from "@/lib/game-data";
import "@/styles/planner.css";
const icons = {
  all: Layers,
  daily: Sun,
  weekly: CalendarRange,
  long_term: Flag,
  boss_fight: Swords,
};

export default function GoalsPage() {
  const [params, setParams] = useSearchParams();
  const {
    character,
    isLoading: characterLoading,
    createCharacter,
    error: characterError,
  } = useCharacter();
  const { goals, isLoading, error, create, edit, complete, reopen, remove, copy, refresh } =
    useGoals({ notify: false });
  const { data: logs = [] } = useQuery({
    queryKey: ["activity_logs"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.ActivityLog.filter({ user_id: user.id });
    },
  });
  const [composer, setComposer] = useState(params.has("new"));
  const [scope, setScope] = useState("all"),
    [view, setView] = useState("list"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("due"),
    [page, setPage] = useState(0);
  const [selected, setSelected] = useState(new Set()),
    [selecting, setSelecting] = useState(false),
    [bulkPending, setBulkPending] = useState(false),
    [confirmBulk, setConfirmBulk] = useState(false);
  const [note, setNote] = useState(""),
    [failure, setFailure] = useState("");
  const today = format(new Date(), "yyyy-MM-dd");
  const [day, setDay] = useState(today);
  const busy =
    bulkPending ||
    create.isPending ||
    edit.isPending ||
    complete.isPending ||
    reopen.isPending ||
    remove.isPending ||
    copy.isPending;
  const active = goals.filter((goal) => goal.status === "active");
  const filtered = useMemo(
    () =>
      goals
        .filter(
          (goal) =>
            goal.status === "active" &&
            (scope === "all" || goal.timeframe === scope) &&
            `${goal.title} ${goal.description || ""}`.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) =>
          sort === "title"
            ? a.title.localeCompare(b.title)
            : sort === "reward"
              ? (b.xp_reward || 0) - (a.xp_reward || 0)
              : (a.due_date || "9999").localeCompare(b.due_date || "9999"),
        ),
    [goals, scope, search, sort],
  );
  const displayed =
    view === "calendar" ? filtered.filter((goal) => goal.due_date === day) : filtered;
  const pages = Math.max(1, Math.ceil(displayed.length / 12)),
    currentPage = Math.min(page, pages - 1),
    visible = displayed.slice(currentPage * 12, (currentPage + 1) * 12);
  const picked = active.filter((goal) => selected.has(goal.id));
  const markers = filtered.reduce((all, goal) => {
    if (goal.due_date) all[goal.due_date] = (all[goal.due_date] || 0) + 1;
    return all;
  }, {});
  async function run(action, message) {
    setFailure("");
    try {
      const result = await action();
      setNote(typeof message === "function" ? message(result) : message);
      return result;
    } catch (err) {
      setFailure(err.message || "Could not save that change.");
      throw err;
    }
  }
  async function bulk(kind) {
    if (busy || !picked.length) return;
    setBulkPending(true);
    setFailure("");
    let processed = 0;
    try {
      for (const goal of picked) {
        if (kind === "complete") await complete.mutateAsync(goal);
        if (kind === "tomorrow") await copy.mutateAsync({ goal, target: copyDates("tomorrow") });
        if (kind === "week") await copy.mutateAsync({ goal, target: copyDates("rest-of-week") });
        if (kind === "delete") await remove.mutateAsync(goal);
        processed++;
        setSelected((old) => {
          const next = new Set(old);
          next.delete(goal.id);
          return next;
        });
      }
      setNote(
        `${processed} ${processed === 1 ? "goal" : "goals"} ${kind === "delete" ? "deleted" : kind === "complete" ? "completed" : "carried forward"}.`,
      );
      setConfirmBulk(false);
    } catch (err) {
      setFailure(`${processed} finished. ${err.message} The remaining goals are still selected.`);
    } finally {
      setBulkPending(false);
    }
  }
  if (isLoading || characterLoading)
    return (
      <div className="empty-state" role="status">
        <span className="loading-orbit" aria-label="Loading planner" />
      </div>
    );
  if (error || characterError)
    return (
      <EmptyChapter
        icon={Sprout}
        title="Let’s Reconnect"
        action={<ActionButton onClick={refresh}>Try Again</ActionButton>}
      >
        Your planner couldn’t load.
      </EmptyChapter>
    );
  if (!character) return <CharacterSetup onSetup={createCharacter} />;
  return (
    <div className="atelier-page planner-page">
      <ChapterIntro
        eyebrow="Your Quest Board"
        title="My Goals"
        icon={Sprout}
        number={String(active.length).padStart(2, "0")}
        actions={
          <ActionButton
            icon={Plus}
            onClick={() => {
              setComposer(!composer);
              setParams({});
            }}
          >
            New Goal
          </ActionButton>
        }
      >
        Pick a quest. Make your move. Watch your character grow.
      </ChapterIntro>
      <QuestStats
        items={[
          {
            label: "Active Quests",
            value: active.length,
            detail: `${active.filter((goal) => goal.timeframe === "daily").length} Daily · ${active.filter((goal) => goal.timeframe === "weekly").length} Weekly`,
            art: "/rpg/v2/equipment/wooden_sword.png",
            tone: "gold",
          },
          {
            label: "Today’s Quests",
            value: active.filter((goal) => goal.timeframe === "daily" && goal.due_date === today)
              .length,
            detail: `${goals.filter((goal) => goal.timeframe === "daily" && goal.due_date === today && goal.status === "completed").length} completed today`,
            art: "/rpg/v2/equipment/truth_lantern.png",
            tone: "mint",
          },
          {
            label: "Quests Completed",
            value: character.goals_completed || 0,
            detail: "Open Quest Log",
            art: "/rpg/v2/achievements/goals_100.png",
            tone: "sky",
            to: "/archive",
          },
        ]}
      />
      <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
      <StatusNote error onDismiss={() => setFailure("")}>
        {failure}
      </StatusNote>
      {composer && (
        <Reveal className="planner-new">
          <GoalComposer
            character={character}
            defaultDate={view === "calendar" ? day : today}
            defaultScope={scope === "all" ? "daily" : scope}
            onCancel={() => {
              setComposer(false);
              setParams({});
            }}
            onSave={async (data) => {
              await run(() => create.mutateAsync(data), "Your next step is on the page.");
              setComposer(false);
              setParams({});
            }}
          />
        </Reveal>
      )}
      <div className="planner-layout">
        <section className="planner-desk" aria-label="Goal planner">
          <div className="planner-controls">
            <div className="folio-tabs" role="group" aria-label="Goal types">
              {[{ id: "all", label: "All" }, ...GOAL_SCOPES].map((item) => {
                const Icon = icons[item.id];
                return (
                  <button
                    key={item.id}
                    aria-pressed={scope === item.id}
                    onClick={() => {
                      setScope(item.id);
                      setPage(0);
                    }}
                  >
                    <Icon size={14} />
                    <span>{item.label}</span>
                    <b>
                      {
                        active.filter((goal) => item.id === "all" || goal.timeframe === item.id)
                          .length
                      }
                    </b>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="planner-tools">
            <div className="folio-search">
              <Search size={14} />
              <input
                aria-label="Search goals"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
                placeholder="Find an intention…"
              />
            </div>
            <ChoiceSelect
              aria-label="Sort goals"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(0);
              }}
            >
              <option value="due">Due Date</option>
              <option value="title">A–Z</option>
              <option value="reward">Base XP</option>
            </ChoiceSelect>
            <div className="planner-view" role="group" aria-label="Planner view">
              <button
                aria-pressed={view === "list"}
                aria-label="List view"
                onClick={() => {
                  setView("list");
                  setPage(0);
                }}
              >
                <List size={16} />
              </button>
              <button
                aria-pressed={view === "calendar"}
                aria-label="Calendar view"
                onClick={() => {
                  setView("calendar");
                  setPage(0);
                }}
              >
                <CalendarDays size={16} />
              </button>
            </div>
            <button
              className="planner-select-toggle"
              aria-pressed={selecting}
              onClick={() => {
                setSelecting(!selecting);
                setSelected(new Set());
              }}
            >
              <CheckSquare size={15} />
              {selecting ? "Done" : "Select"}
            </button>
          </div>
          {selecting && (
            <div className="planner-bulk">
              <button
                className="bulk-select-all"
                onClick={() =>
                  setSelected((old) => {
                    const next = new Set(old);
                    const clear = visible.every((goal) => old.has(goal.id));
                    visible.forEach((goal) => (clear ? next.delete(goal.id) : next.add(goal.id)));
                    return next;
                  })
                }
              >
                <CheckSquare size={14} />
                {picked.length} Selected
              </button>
              <ActionButton
                icon={Check}
                className="quiet"
                disabled={!picked.length || busy}
                onClick={() => bulk("complete")}
              >
                Complete
              </ActionButton>
              <ActionButton
                className="quiet"
                disabled={!picked.length || busy}
                onClick={() => bulk("tomorrow")}
              >
                Tomorrow
              </ActionButton>
              <ActionButton
                className="quiet"
                disabled={!picked.length || busy || !copyDates("rest-of-week").length}
                onClick={() => bulk("week")}
              >
                Rest of Week
              </ActionButton>
              <ActionButton
                icon={Trash2}
                className="danger"
                disabled={!picked.length || busy}
                onClick={() => setConfirmBulk(!confirmBulk)}
              >
                Delete
              </ActionButton>
              <button aria-label="Clear selection" onClick={() => setSelected(new Set())}>
                <X size={15} />
              </button>
              {confirmBulk && (
                <div className="bulk-confirm">
                  <p>Delete {picked.length} selected goals? This removes their records.</p>
                  <ActionButton
                    className="danger"
                    pending={bulkPending}
                    onClick={() => bulk("delete")}
                  >
                    Confirm Delete
                  </ActionButton>
                  <ActionButton className="quiet" onClick={() => setConfirmBulk(false)}>
                    Keep Them
                  </ActionButton>
                </div>
              )}
            </div>
          )}
          <div className={view === "calendar" ? "planner-calendar-layout" : "planner-list-layout"}>
            {view === "calendar" && (
              <div className="planner-calendar">
                <CalendarGrid
                  value={day}
                  onChange={(date) => {
                    setDay(date);
                    setPage(0);
                  }}
                  markers={markers}
                />
                <div className="calendar-open-goals">
                  <span>{filtered.filter((goal) => !goal.due_date).length} undated goals</span>
                  <button onClick={() => setView("list")}>View List ↗</button>
                </div>
              </div>
            )}
            <div className="planner-task-list">
              {view === "calendar" && (
                <div className="planner-day-heading">
                  <div>
                    <span className="atelier-eyebrow">Your Day</span>
                    <h2>{format(new Date(day + "T00:00:00"), "EEEE, MMM d")}</h2>
                  </div>
                  <button
                    aria-label="Add a goal on selected date"
                    onClick={() => setComposer(true)}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              )}
              {visible.map((goal, index) => (
                <PlannerTask
                  key={goal.id}
                  goal={goal}
                  character={character}
                  logs={logs}
                  index={index}
                  busy={busy}
                  selectionMode={selecting}
                  selected={selected.has(goal.id)}
                  onSelect={(id) =>
                    setSelected((old) => {
                      const next = new Set(old);
                      next.has(id) ? next.delete(id) : next.add(id);
                      return next;
                    })
                  }
                  onToggle={(item) => run(() => complete.mutateAsync(item))}
                  onEdit={(id, data) => run(() => edit.mutateAsync({ id, data }), "Goal updated.")}
                  onDelete={(item) =>
                    run(
                      () => remove.mutateAsync(item),
                      "Goal deleted. Earned progression stays with you.",
                    )
                  }
                  onCopy={(item, dates) =>
                    run(
                      () => copy.mutateAsync({ goal: item, target: dates }),
                      (count) =>
                        count
                          ? `Added ${count} ${count === 1 ? "copy" : "copies"} to your planner.`
                          : "Already planned on those dates.",
                    )
                  }
                />
              ))}
              {!visible.length && (
                <EmptyChapter
                  icon={Sprout}
                  title={view === "calendar" ? "A Little Open Space" : "Room for a Beginning"}
                  action={
                    <ActionButton icon={Plus} onClick={() => setComposer(true)}>
                      Add a Goal
                    </ActionButton>
                  }
                >
                  {search
                    ? "No goals match your search."
                    : "Give a meaningful next step a place in your day."}
                </EmptyChapter>
              )}
              <Pagination
                scrollTarget=".planner-desk"
                page={currentPage}
                pages={pages}
                onChange={setPage}
                label="Goal pages"
              />
            </div>
          </div>
        </section>
        <QuickPresets
          key={character.user_id}
          userId={character.user_id}
          pending={busy}
          onAdd={(preset) =>
            run(
              () =>
                create.mutateAsync({
                  title: preset.title,
                  description: preset.description,
                  timeframe: preset.timeframe,
                  xp_reward: XP_REWARDS[preset.timeframe],
                  due_date: today,
                  status: "active",
                }),
              "Added to today’s plan.",
            ).catch(() => {})
          }
        />
      </div>
    </div>
  );
}
