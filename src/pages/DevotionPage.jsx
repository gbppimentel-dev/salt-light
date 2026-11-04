import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Feather,
  Flame,
  Pencil,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { addDays, format } from "date-fns";
import RpgIcon from "@/components/character/RpgIcon";
import { EQUIPMENT, JOB_TREE, SKILLS } from "@/lib/game-data";
import { useQuery } from "@tanstack/react-query";
import db from "@/api/db";
import { useCharacter } from "@/hooks/useCharacter";
import useDevotions from "@/hooks/useDevotions";
import useLocalDate from "@/hooks/useLocalDate";
import useCoverScreen from "@/hooks/useCoverScreen";
import { devotionStreak, previewDevotionReward, savedDevotionReward } from "@/lib/devotion";
import { getDailyVerse } from "@/lib/daily-verses";
import { getChurchReading } from "@/lib/devotion-schedule";
import { moveViewport } from "@/lib/viewport";
import CharacterSetup from "@/components/character/CharacterSetup";
import DevotionForm from "@/components/devotion/DevotionForm";
import DevotionDownload from "@/components/devotion/DevotionDownload";
import MonthlyGrid from "@/components/devotion/MonthlyGrid";
import RewardEquation from "@/components/dashboard/RewardEquation";
import {
  ActionButton,
  ChapterIntro,
  EmptyChapter,
  Reveal,
  StatusNote,
} from "@/components/ui/Atelier";
import Pagination from "@/components/ui/pagination";
import "@/styles/devotion.css";

export default function DevotionPage() {
  const cover = useCoverScreen();
  const [coverView, setCoverView] = useState("read");
  const {
    character,
    isLoading: characterLoading,
    error: characterError,
    createCharacter,
  } = useCharacter();
  const { entries, isLoading, error, save, refresh } = useDevotions();
  const { data: logs = [] } = useQuery({
    queryKey: ["activity_logs"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.ActivityLog.filter({ user_id: user.id });
    },
  });
  const localDate = useLocalDate(),
    today = format(localDate, "yyyy-MM-dd");
  const [selected, setSelected] = useState(today),
    [editing, setEditing] = useState(false),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(0),
    [receipt, setReceipt] = useState(false),
    [downloadError, setDownloadError] = useState(""),
    [message, setMessage] = useState("");
  const writing = useRef(null);
  useEffect(() => {
    setSelected(today);
    setEditing(false);
  }, [today]);
  const streak = useMemo(
    () => devotionStreak(entries, character, localDate),
    [entries, character, localDate],
  );
  const preview = useMemo(
    () => previewDevotionReward(entries, character, localDate),
    [entries, character, localDate],
  );
  const entry = entries.find((item) => item.date === selected);
  const scheduled = getChurchReading(selected);
  const savedReward = savedDevotionReward(entry, logs);
  const reward = entry ? savedReward : preview;
  const filtered = useMemo(
    () =>
      [...entries]
        .filter((item) =>
          `${item.bible_verse} ${item.notes}`.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [entries, search],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 5)),
    current = Math.min(page, pages - 1);
  function select(date) {
    setSelected(date);
    setEditing(false);
    setReceipt(false);
    setDownloadError("");
    setMessage("");
    setCoverView(date === today ? "read" : "reflect");
    requestAnimationFrame(() => moveViewport(writing.current));
  }
  if (isLoading || characterLoading)
    return (
      <div className="empty-state" role="status">
        <span className="loading-orbit" aria-label="Loading journal" />
      </div>
    );
  if (error || characterError)
    return (
      <EmptyChapter
        icon={BookOpen}
        title="Your Journal Couldn’t Load"
        action={<ActionButton onClick={refresh}>Try Again</ActionButton>}
      >
        Your words are still yours. Reconnect to return to them.
      </EmptyChapter>
    );
  if (!character) return <CharacterSetup onSetup={createCharacter} />;
  const draftKey = `salt-light-journal-${character.user_id}-${today}`;
  return (
    <div className="atelier-page devotion-page" data-cover-view={cover ? coverView : undefined}>
      <ChapterIntro
        eyebrow="Your Daily Devotion"
        title="Devotion"
        icon={Feather}
        number={String(streak.entries).padStart(2, "0")}
      >
        A passage, a reflection, and a little growth every day.
      </ChapterIntro>
      {cover && (
        <nav className="cover-journal-tabs" aria-label="Journal views">
          {[
            { id: "read", label: "Read", icon: BookOpen },
            { id: "reflect", label: "Reflect", icon: Pencil },
            { id: "pages", label: "Past Pages", icon: Search },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={coverView === id}
              onClick={() => setCoverView(id)}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
      )}
      <details
        className="devotion-rhythm-details"
        open={!cover || undefined}
        hidden={cover && coverView !== "pages"}
      >
        <summary>
          <Flame size={16} />
          {streak.current} day streak · {streak.entries} reflections
          <ChevronDown size={16} />
        </summary>
        <section className="devotion-rhythm">
          <div className="devotion-flame">
            <span className="devotion-flame-mark">
              <Flame size={26} />
            </span>
            <strong>
              {streak.current}
              <span>Reflection Streak</span>
            </strong>
            <div className="devotion-streak-beads" aria-label="Your last seven reflection days">
              {Array.from({ length: 7 }, (_, i) => {
                const day = addDays(localDate, i - 6),
                  key = format(day, "yyyy-MM-dd"),
                  done = entries.some((entry) => entry.date === key);
                return (
                  <span
                    key={key}
                    data-done={done}
                    data-today={key === today}
                    aria-label={`${format(day, "MMM d")}: ${done ? "Reflection Saved" : "No Reflection"}`}
                  >
                    <small>{format(day, "EEEEE")}</small>
                    <i>{done ? <Check size={11} /> : key === today ? <span /> : null}</i>
                  </span>
                );
              })}
            </div>
          </div>
          <dl>
            <div>
              <dt>Longest Walk</dt>
              <dd>
                {streak.longest}
                <small>entries</small>
              </dd>
            </div>
            <div>
              <dt>Pages Written</dt>
              <dd>
                {streak.entries}
                <small>reflections</small>
              </dd>
            </div>
          </dl>
          <div className="devotion-protection" data-active={Boolean(streak.protection.length)}>
            <RpgIcon
              src={
                [...EQUIPMENT, ...JOB_TREE, ...SKILLS].find(
                  (item) => item.name === streak.protection[0],
                )?.icon || "/rpg/v2/equipment/truth_lantern.png"
              }
              size={44}
            />
            <div>
              <strong>
                {streak.protection.length ? "Streak Guard Active" : "Keep Your Streak Growing"}
              </strong>
              <p>
                {streak.protection.length
                  ? `${streak.protection.join(" · ")} bridges one missed day. Missed days earn no rewards.`
                  : "Reflections on consecutive days keep your streak growing."}
              </p>
              {streak.protectedGap && <span>Your current gap is protected.</span>}
            </div>
          </div>
        </section>
      </details>
      <StatusNote onDismiss={() => setMessage("")}>{message}</StatusNote>
      <div className="devotion-layout">
        <Reveal className="devotion-writing" hidden={cover && coverView === "pages"}>
          <div ref={writing} className="journal-page-heading">
            <div>
              <span className="atelier-eyebrow">
                {selected === today ? "Today’s Page" : "From Your Journal"}
              </span>
              <h2>{format(new Date(selected + "T00:00:00"), "MMMM d, yyyy")}</h2>
            </div>
            {(selected !== today || (entry && !editing)) && (
              <div className="journal-page-actions" hidden={cover && coverView === "read"}>
                {entry && !editing && (
                  <>
                    <DevotionDownload entry={entry} onError={setDownloadError} />
                    <ActionButton
                      icon={Pencil}
                      className="quiet"
                      onClick={() => {
                        setEditing(true);
                        setCoverView("reflect");
                      }}
                    >
                      Edit Reflection
                    </ActionButton>
                  </>
                )}
                {selected !== today && (
                  <ActionButton
                    icon={X}
                    className="quiet journal-today-action"
                    onClick={() => select(today)}
                  >
                    Back to Today
                  </ActionButton>
                )}
              </div>
            )}
          </div>
          <StatusNote error onDismiss={() => setDownloadError("")}>
            {downloadError}
          </StatusNote>
          {(reward || entry) && (!cover || coverView === "reflect") && (
            <div className="journal-reward-line">
              <div>
                <Check size={15} />
                <span>{entry ? "Already Earned" : "On Completion"}</span>
                {!entry && preview.day > 1 && (
                  <small>Reflection {preview.day} · streak bonus included</small>
                )}
              </div>
              <button
                type="button"
                disabled={!reward}
                aria-expanded={receipt}
                onClick={() => setReceipt(!receipt)}
                className="resource-pair"
              >
                <span>
                  <Zap size={13} />
                  <strong>{reward?.xp.total ?? entry?.xp_earned ?? 0}</strong> XP
                </span>
                {reward && (
                  <span>
                    <Sparkles size={13} />
                    <strong>{reward.faith.total}</strong> Faith
                  </span>
                )}
                <span className="journal-receipt-link">{receipt ? "Close" : "Breakdown"}</span>
              </button>
            </div>
          )}
          {receipt && reward && (!cover || coverView === "reflect") && (
            <div className="journal-receipt">
              <RewardEquation reward={reward.xp} />
              <RewardEquation reward={reward.faith} unit="Faith" />
              {Boolean(reward.sp?.total) && <RewardEquation reward={reward.sp} unit="SP" />}
              {!entry && preview.day > 1 && (
                <p>
                  Base includes {preview.day - 1} prior reflections: +{(preview.day - 1) * 5} XP and
                  +{(preview.day - 1) * 2} Faith. Passive streak bonuses use reflection{" "}
                  {preview.day}.
                </p>
              )}
            </div>
          )}
          {entry && !editing ? (
            <>
              {cover && (
                <DevotionForm
                  key={`saved-reading-${selected}`}
                  initialVerse={entry.bible_verse}
                  initialNotes={entry.notes}
                  isEditing
                  readOnly
                  coverView={coverView}
                  onSubmit={() => {}}
                />
              )}
              <article className="saved-reflection" hidden={cover && coverView !== "reflect"}>
                <div className="saved-reflection-mark">
                  <BookOpen size={28} strokeWidth={1} />
                  <span>Reflection {entry.streak_day || 1}</span>
                </div>
                <h2>{entry.bible_verse}</h2>
                <p>{entry.notes}</p>
                <footer>
                  <span>
                    <Check size={13} />A Moment Kept
                  </span>
                  <small>Editing this entry never grants rewards again.</small>
                </footer>
              </article>
            </>
          ) : selected === today || entry ? (
            <DevotionForm
              key={`${selected}-${editing ? "edit" : "write"}`}
              initialVerse={
                entry?.bible_verse ||
                scheduled?.reference ||
                getDailyVerse(localDate).attribution.replace(/ · WEB$/, "")
              }
              scheduled={scheduled}
              initialNotes={entry?.notes || ""}
              draftKey={entry ? undefined : draftKey}
              isEditing={Boolean(entry)}
              coverView={cover ? coverView : undefined}
              isSubmitting={save.isPending}
              onCancel={editing ? () => setEditing(false) : undefined}
              onSubmit={async (data) => {
                await save.mutateAsync({ ...data, entry });
                setEditing(false);
                if (!entry) localStorage.removeItem(draftKey);
                setMessage(entry ? "Your reflection has been updated." : "");
              }}
            />
          ) : (
            <EmptyChapter
              icon={BookOpen}
              title="An Unwritten Page"
              action={<ActionButton onClick={() => select(today)}>Return to Today</ActionButton>}
            >
              There’s no reflection on this date. A new page is waiting for you today.
            </EmptyChapter>
          )}
        </Reveal>
        <aside className="devotion-index" hidden={cover && coverView !== "pages"}>
          <div className="journal-month-section">
            <div className="folio-heading">
              <h2>Your Rhythm</h2>
              <BookOpen size={17} />
            </div>
            <MonthlyGrid devotions={entries} value={selected} onSelect={select} />
          </div>
          <section className="journal-index-section">
            <div className="folio-heading">
              <h2>Past Pages</h2>
              <span>{entries.length}</span>
            </div>
            <div className="folio-search">
              <Search size={14} />
              <input
                aria-label="Search reflections"
                placeholder="A passage or a thought…"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
              />
            </div>
            <div className="journal-index-list">
              {filtered.slice(current * 5, (current + 1) * 5).map((item) => (
                <button
                  key={item.id}
                  data-selected={selected === item.date}
                  aria-pressed={selected === item.date}
                  onClick={() => select(item.date)}
                >
                  <time dateTime={item.date}>
                    <strong>{format(new Date(item.date + "T00:00:00"), "dd")}</strong>
                    <span>{format(new Date(item.date + "T00:00:00"), "MMM")}</span>
                  </time>
                  <div>
                    <strong>{item.bible_verse}</strong>
                    <p>{item.notes}</p>
                  </div>
                  <span>↗</span>
                </button>
              ))}
            </div>
            {!filtered.length && (
              <p className="journal-index-empty">
                {search
                  ? "No reflections match your search."
                  : "Your first page starts the collection."}
              </p>
            )}
            <Pagination
              scrollTarget=".journal-index-section"
              page={current}
              pages={pages}
              onChange={setPage}
              label="Reflection pages"
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
