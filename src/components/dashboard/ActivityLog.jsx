import { moveViewport } from "@/lib/viewport";
import Pagination from "@/components/ui/pagination";
import db from "@/api/db";
import RewardEquation from "./RewardEquation";
import { ACTIVITY_LABELS, activityEquations, activityRewards, groupActivity } from "@/lib/activity";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion } from "framer-motion";
import { format, isToday } from "date-fns";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Compass,
  Search,
  Sparkles,
  Target,
  Trophy,
  Undo2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import "@/styles/activity-ledger.css";

const PAGE_SIZE = 10;
const EMPTY = [];
function timeLabel(time) {
  return time
    ? format(new Date(time), isToday(new Date(time)) ? "'Today,' p" : "MMM d, yyyy · p")
    : "Date unavailable";
}
function EventRow({ event, index }) {
  const reopened = event.metadata?.kind === "goal-reopened";
  const milestone = event.records.some((record) => record.action_type === "achievement_unlocked");
  const devotion = event.source.startsWith("Devotion:");
  const goal = event.source.startsWith("Goal:");
  const Icon = reopened
    ? Undo2
    : devotion
      ? BookOpen
      : goal
        ? Target
        : milestone
          ? Trophy
          : event.records.some((record) => record.action_type === "job_changed")
            ? Compass
            : Sparkles;
  const equations = activityEquations(event);
  return (
    <li className="activity-event">
      <span className="activity-event-number" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="activity-event-icon" aria-hidden="true">
        <Icon size={16} strokeWidth={1.6} />
      </span>
      <div className="activity-event-content">
        <div className="activity-event-main">
          <div>
            <span className="activity-event-category">
              {reopened
                ? "Reopened"
                : devotion
                  ? "Devotion"
                  : goal
                    ? "Goal"
                    : milestone
                      ? "Milestone"
                      : "Journey"}
            </span>
            <h3>{event.source.replace(/^(Goal|Devotion|Milestone):\s*/, "")}</h3>
          </div>
          <time dateTime={event.time ? new Date(event.time).toISOString() : undefined}>
            {timeLabel(event.time)}
          </time>
        </div>
        {Object.values(event.metadata?.settled || {}).some(Boolean) && (
          <p className="activity-detail-note">
            Previously spent rewards offset:{" "}
            {Object.entries(event.metadata.settled)
              .filter(([, value]) => value)
              .map(([unit, value]) => `${value} ${unit.toUpperCase()}`)
              .join(" · ")}
          </p>
        )}
        {equations.length ? (
          <div className="activity-event-equations">
            {equations.map((entry, i) => (
              <div key={i}>
                <RewardEquation reward={entry.reward} unit={entry.unit} recorded={entry.recorded} />
                {entry.note && <p className="activity-detail-note">{entry.note}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="activity-event-state">
            {activityRewards(event).map((reward, i) => (
              <span key={i} data-type={reward.type}>
                {reward.type === "milestone" && <Check size={11} />}
                {reward.label}
              </span>
            ))}
            {event.metadata?.retained ? (
              <span>Historical completion · no additional reward</span>
            ) : (
              !event.metadata &&
              event.records.map((record, i) => (
                <span key={i}>
                  {ACTIVITY_LABELS[record.action_type] || record.action_type}
                  {record.modifiers && !event.metadata ? ` · ${record.modifiers}` : ""}
                </span>
              ))
            )}
          </div>
        )}
      </div>
    </li>
  );
}
export default function ActivityLog() {
  const [expanded, setExpanded] = useState(false);
  const [opening, setOpening] = useState(false);
  const movement = useRef(null);
  useEffect(() => () => movement.current?.abort(), []);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const section = useRef(null);
  const toggle = useRef(null);
  const reduce = useReducedMotion();
  const {
    data: logs = EMPTY,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["activity_logs"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.ActivityLog.filter({ user_id: user.id });
    },
  });
  const events = useMemo(() => groupActivity(logs), [logs]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter(
      (event) =>
        !query ||
        `${event.source} ${timeLabel(event.time)} ${event.records.map((record) => `${record.modifiers || ""} ${record.amount ?? ""} ${ACTIVITY_LABELS[record.action_type] || record.action_type}`).join(" ")}`
          .toLowerCase()
          .includes(query),
    );
  }, [events, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  async function open() {
    if (opening) return;
    movement.current?.abort();
    const controller = new AbortController();
    movement.current = controller;
    setOpening(true);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await moveViewport(section.current, { signal: controller.signal });
    if (controller.signal.aborted) return;
    setExpanded(true);
    setOpening(false);
  }
  function close() {
    movement.current?.abort();
    setOpening(false);
    setExpanded(false);
    toggle.current?.focus({ preventScroll: true });
    const header =
      document.querySelector(".workspace-header")?.getBoundingClientRect().height || 94;
    window.scrollTo({
      top: Math.max(0, window.scrollY + section.current.getBoundingClientRect().top - header - 16),
      behavior: reduce ? "instant" : "smooth",
    });
  }
  return (
    <section
      ref={section}
      className="activity-ledger"
      data-expanded={expanded}
      data-opening={opening}
      aria-labelledby="activity-heading"
    >
      <div className="activity-heading">
        <div className="activity-ledger-title">
          <span className="activity-kicker">The Record</span>
          <h2 id="activity-heading">
            Recent Activity
            <span className="activity-entry-count" aria-label={`${events.length} events`}>
              {events.length}
              <i>Events</i>
            </span>
          </h2>
        </div>
        <p className="activity-latest">
          {isLoading ? (
            "Loading…"
          ) : error ? (
            "Activity couldn’t refresh."
          ) : events.length ? (
            <>
              <span>Latest · {timeLabel(events[0].time)}</span>
              <strong>{events[0].source.replace(/^(Goal|Devotion|Milestone):\s*/, "")}</strong>
            </>
          ) : (
            "No activity yet."
          )}
        </p>
        <div className="activity-heading-actions">
          {error && (
            <button type="button" className="text-link" onClick={() => refetch()}>
              Retry
            </button>
          )}
          <button
            ref={toggle}
            type="button"
            className="activity-open"
            onClick={() => (expanded || opening ? close() : open())}
            disabled={isLoading || !logs.length}
            aria-expanded={expanded}
            aria-controls="activity-history"
          >
            <span>{expanded || opening ? "Close Activity" : "View Activity"}</span>
            <i>{expanded || opening ? <ArrowUp size={16} /> : <ArrowDown size={16} />}</i>
          </button>
        </div>
      </div>
      <div
        id="activity-history"
        className="activity-reveal"
        data-open={expanded}
        data-opening={opening || undefined}
        aria-hidden={!expanded}
        inert={expanded ? undefined : ""}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        <div className="activity-reveal-clip">
          <div className="activity-history">
            <div className="activity-search">
              <Search size={15} />
              <input
                aria-label="Search activity"
                placeholder="Search Activity"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
              />
              <span className="activity-result-count" aria-live="polite">
                {filtered.length} events
              </span>
            </div>
            {visible.length ? (
              <ol key={`${search}:${currentPage}`} className="activity-history-list">
                {visible.map((event, index) => (
                  <EventRow key={event.id} event={event} index={currentPage * PAGE_SIZE + index} />
                ))}
              </ol>
            ) : (
              <p className="empty-state">No activity matches your search.</p>
            )}
            <Pagination
              scrollTarget=".activity-ledger"
              page={currentPage}
              pages={pages}
              onChange={setPage}
              label="Activity pages"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
