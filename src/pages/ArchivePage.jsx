import QuestStats from "@/components/ui/QuestStats";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useMemo, useState } from "react";
import { Archive, ArrowUpRight, CheckSquare, Download, Search, Trash2, Undo2 } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import db from "@/api/db";
import { useGoals } from "@/hooks/useGoals";
import { useCharacter } from "@/hooks/useCharacter";
import { goalRewardHistory } from "@/lib/goal-rewards";
import PlannerTask from "@/components/goals/PlannerTask";
import { ActionButton, ChapterIntro, EmptyChapter, StatusNote } from "@/components/ui/Atelier";
import Pagination from "@/components/ui/pagination";
import "@/styles/planner.css";
import "@/styles/archive.css";

export default function ArchivePage() {
  const { goals, isLoading, error, reopen, remove, copy, refresh } = useGoals({ notify: false });
  const { character } = useCharacter();
  const { data: logs = [] } = useQuery({
    queryKey: ["activity_logs"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.ActivityLog.filter({ user_id: user.id });
    },
  });
  const [search, setSearch] = useState(""),
    [month, setMonth] = useState("all"),
    [sort, setSort] = useState("recent"),
    [page, setPage] = useState(0),
    [selecting, setSelecting] = useState(false),
    [selected, setSelected] = useState(new Set());
  const [pending, setPending] = useState(false),
    [confirming, setConfirming] = useState(false),
    [note, setNote] = useState(""),
    [failure, setFailure] = useState("");
  const completed = goals.filter((goal) => goal.status === "completed");
  const months = [
    ...new Set(completed.map((goal) => goal.completed_date?.slice(0, 7)).filter(Boolean)),
  ]
    .sort()
    .reverse();
  const filtered = useMemo(
    () =>
      goals
        .filter(
          (goal) =>
            goal.status === "completed" &&
            (month === "all" || goal.completed_date?.startsWith(month)) &&
            `${goal.title} ${goal.description || ""}`.toLowerCase().includes(search.toLowerCase()),
        )
        .sort(
          (a, b) =>
            (sort === "recent" ? -1 : 1) *
            (a.completed_date || "").localeCompare(b.completed_date || ""),
        ),
    [goals, month, search, sort],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 10)),
    current = Math.min(page, pages - 1),
    visible = filtered.slice(current * 10, (current + 1) * 10);
  const recorded = completed.map((goal) => goalRewardHistory(goal, logs).reward).filter(Boolean);
  const picked = completed.filter((goal) => selected.has(goal.id));
  const busy = pending || reopen.isPending || remove.isPending || copy.isPending;
  async function run(action, message) {
    setFailure("");
    try {
      const result = await action();
      setNote(typeof message === "function" ? message(result) : message);
      return result;
    } catch (err) {
      setFailure(err.message);
      throw err;
    }
  }
  async function bulk(removeRecords) {
    if (busy) return;
    setPending(true);
    try {
      for (const goal of picked) {
        await (removeRecords ? remove.mutateAsync(goal) : reopen.mutateAsync(goal));
        setSelected((old) => {
          const next = new Set(old);
          next.delete(goal.id);
          return next;
        });
      }
      setNote(
        removeRecords
          ? "Selected records deleted. Earned progression is kept."
          : "Selected goals reopened. Their recorded rewards were reversed.",
      );
      setConfirming(false);
    } catch (err) {
      setFailure(err.message + " Unfinished records remain selected.");
    } finally {
      setPending(false);
    }
  }
  function download() {
    const cell = (value) =>
      '"' +
      String(value || "")
        .replace(/^[=+\-@]/, "'$&")
        .replace(/"/g, '""') +
      '"';
    const lines = [
      ["Goal", "Details", "Type", "Completed", "Recorded XP", "Recorded Faith"],
      ...filtered.map((goal) => {
        const reward = goalRewardHistory(goal, logs).reward;
        return [
          goal.title,
          goal.description,
          goal.timeframe,
          goal.completed_date,
          reward?.xp.total,
          reward?.faith.unknown ? "" : reward?.faith.total,
        ];
      }),
    ];
    const blob = new Blob(["\ufeff" + lines.map((row) => row.map(cell).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "salt-light-completed-goals.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (isLoading)
    return (
      <div className="empty-state" role="status">
        <span className="loading-orbit" aria-label="Loading collection" />
      </div>
    );
  if (error)
    return (
      <EmptyChapter
        title="Your Collection Couldn’t Load"
        action={<ActionButton onClick={refresh}>Try Again</ActionButton>}
      />
    );
  return (
    <div className="atelier-page archive-page">
      <ChapterIntro
        eyebrow="Your Quest Log"
        title="Completed Goals"
        icon={Archive}
        number={String(completed.length).padStart(2, "0")}
        actions={
          <ActionButton
            icon={Download}
            className="quiet"
            disabled={!filtered.length}
            onClick={download}
          >
            Download Record
          </ActionButton>
        }
      >
        Every quest has a story. Here are the ones you’ve conquered.
      </ChapterIntro>
      <QuestStats
        items={[
          {
            label: "Quests Completed",
            value: completed.length,
            detail: "Your victories, kept",
            art: "/rpg/v2/achievements/goals_100.png",
            tone: "gold",
          },
          {
            label: "Recorded XP",
            value: recorded.reduce((sum, reward) => sum + reward.xp.total, 0),
            unit: "XP",
            detail: "From saved reward receipts",
            art: "/rpg/v2/equipment/mana_crystal.png",
            tone: "sky",
          },
          {
            label: "Recorded Faith",
            value: recorded.reduce((sum, reward) => sum + reward.faith.total, 0),
            detail: "From saved reward receipts",
            art: "/rpg/v2/equipment/sanctuary_amulet.png",
            tone: "mint",
          },
        ]}
      />
      <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
      <StatusNote error onDismiss={() => setFailure("")}>
        {failure}
      </StatusNote>
      <section className="archive-ledger">
        <div className="archive-tools">
          <div className="folio-search">
            <Search size={15} />
            <input
              aria-label="Search completed goals"
              value={search}
              placeholder="Find a finished intention…"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
            />
          </div>
          <ChoiceSelect
            aria-label="Completion month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setPage(0);
            }}
          >
            <option value="all">Every Month</option>
            {months.map((key) => (
              <option key={key} value={key}>
                {format(new Date(key + "-01T00:00:00"), "MMMM yyyy")}
              </option>
            ))}
          </ChoiceSelect>
          <ChoiceSelect
            aria-label="Sort completed goals"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(0);
            }}
          >
            <option value="recent">Newest First</option>
            <option value="oldest">Oldest First</option>
          </ChoiceSelect>
          <ActionButton
            className="quiet"
            icon={CheckSquare}
            onClick={() => {
              setSelecting(!selecting);
              setSelected(new Set());
            }}
          >
            {selecting ? "Done" : "Select"}
          </ActionButton>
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
              {picked.length} Selected
            </button>
            <ActionButton
              className="quiet"
              icon={Undo2}
              disabled={!picked.length || busy}
              onClick={() => bulk(false)}
            >
              Reopen
            </ActionButton>
            <ActionButton
              className="danger"
              icon={Trash2}
              disabled={!picked.length || busy}
              onClick={() => setConfirming(!confirming)}
            >
              Delete
            </ActionButton>
            {confirming && (
              <div className="bulk-confirm">
                <p>Delete {picked.length} goal records permanently? Their progression is kept.</p>
                <ActionButton className="quiet" onClick={() => setConfirming(false)}>
                  Keep Them
                </ActionButton>
                <ActionButton className="danger" pending={pending} onClick={() => bulk(true)}>
                  Confirm Delete
                </ActionButton>
              </div>
            )}
          </div>
        )}
        {visible.map((goal, index) => (
          <div key={goal.id} className="archive-entry">
            <div
              className="archive-date-stamp"
              data-repeat={index > 0 && visible[index - 1].completed_date === goal.completed_date}
            >
              <strong>
                {goal.completed_date
                  ? format(new Date(goal.completed_date + "T00:00:00"), "dd")
                  : "—"}
              </strong>
              <span>
                {goal.completed_date
                  ? format(new Date(goal.completed_date + "T00:00:00"), "MMM yyyy")
                  : "Completed"}
              </span>
            </div>
            <PlannerTask
              goal={goal}
              character={character}
              logs={logs}
              index={index}
              busy={busy}
              selected={selected.has(goal.id)}
              selectionMode={selecting}
              onSelect={(id) =>
                setSelected((old) => {
                  const next = new Set(old);
                  next.has(id) ? next.delete(id) : next.add(id);
                  return next;
                })
              }
              onToggle={(item) => run(() => reopen.mutateAsync(item))}
              onDelete={(item) => run(() => remove.mutateAsync(item), "Goal record deleted.")}
              onCopy={(item, dates) =>
                run(
                  () => copy.mutateAsync({ goal: item, target: dates }),
                  (count) => `Added ${count} new ${count === 1 ? "copy" : "copies"}.`,
                )
              }
            />
          </div>
        ))}
        {!visible.length && (
          <EmptyChapter
            icon={Archive}
            title={completed.length ? "No Matching Memories" : "Your Story Is Still Unfolding"}
            action={
              <Link className="atelier-button" to="/goals">
                Find Your Next Step <ArrowUpRight size={15} />
              </Link>
            }
          >
            {completed.length
              ? "Try another month or a different search."
              : "Your completed goals will find their place here."}
          </EmptyChapter>
        )}
        <Pagination
          scrollTarget=".archive-ledger"
          page={current}
          pages={pages}
          onChange={setPage}
          label="Completed goal pages"
        />
      </section>
    </div>
  );
}
