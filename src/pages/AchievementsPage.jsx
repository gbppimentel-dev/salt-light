import { moveViewport } from "@/lib/viewport";
import Tooltip from "@/components/ui/tooltip";
import { celebrate } from "@/lib/celebrations";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Feather,
  Flag,
  Lock,
  Search,
  Shield,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCharacter } from "@/hooks/useCharacter";
import { ACHIEVEMENT_CATEGORIES } from "@/lib/achievements";
import {
  ACHIEVEMENT_RANKS,
  ACHIEVEMENT_SERIES,
  formatAchievementTarget,
} from "@/lib/achievement-design";
import RpgIcon from "@/components/character/RpgIcon";
import CharacterSetup from "@/components/character/CharacterSetup";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";
import { ActionButton, ChapterIntro, EmptyChapter, Reveal } from "@/components/ui/Atelier";
import "@/styles/milestones.css";
const categoryIcons = {
  all: Trophy,
  progress: Flag,
  faith: BookOpen,
  equipment: Shield,
  skills: Sparkles,
  vocation: Compass,
  discovery: Feather,
};
function Medal({ achievement, next = false }) {
  return (
    <article
      id={`milestone-${achievement.id}`}
      tabIndex={-1}
      className="medal-record"
      data-earned={achievement.unlocked}
      data-next={next}
      data-tier={achievement.tier}
    >
      <div className="medal-art">
        <span aria-hidden="true" />
        <RpgIcon src={achievement.icon} size={87} />
        {achievement.unlocked ? (
          <i>
            <Check size={11} />
          </i>
        ) : (
          <i>
            <Lock size={10} />
          </i>
        )}
      </div>
      <div className="medal-copy">
        <div>
          <span>{achievement.rarity}</span>
          <span>{achievement.unlocked ? "Earned" : next ? "Next Step" : "To Discover"}</span>
        </div>
        <h3>{achievement.name}</h3>
        <p>{achievement.description}</p>
        <small>{formatAchievementTarget(achievement)}</small>
      </div>
      <footer>
        <div>
          <span>
            {achievement.unlocked
              ? "Unlocked"
              : `${Math.min(achievement.current, achievement.target).toLocaleString()} / ${achievement.target.toLocaleString()}`}
          </span>
          <strong>{achievement.percent}%</strong>
        </div>
        <div
          className="medal-progress"
          role="progressbar"
          aria-valuenow={achievement.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress toward ${achievement.name}`}
        >
          <span style={{ "--progress": `${achievement.percent}%` }} />
        </div>
      </footer>
    </article>
  );
}
export default function AchievementsPage() {
  const { character, achievementState, isLoading, error, refetch, createCharacter } =
    useCharacter();
  const [category, setCategory] = useState("all"),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [expanded, setExpanded] = useState(new Set()),
    [previewId, setPreviewId] = useState("story_ark");
  const near = [...achievementState.evaluated]
    .filter((item) => !item.unlocked && item.percent > 0)
    .sort((a, b) => b.percent - a.percent || a.target - b.target)
    .slice(0, 3);
  const newest = achievementState.evaluated.filter((item) => item.unlocked).slice(-4);
  const groups = useMemo(
    () =>
      [...ACHIEVEMENT_SERIES]
        .sort((a, b) => Number(b.id === "stories") - Number(a.id === "stories"))
        .map((series) => {
          const all = achievementState.evaluated
            .filter((item) => item.seriesId === series.id)
            .sort((a, b) => a.seriesStep - b.seriesStep);
          const visible = all.filter(
            (item) =>
              (category === "all" || item.category === category) &&
              (status !== "earned" || item.unlocked) &&
              (status !== "open" || !item.unlocked) &&
              `${item.name} ${item.description} ${item.reference || ""} ${item.rarity}`
                .toLowerCase()
                .includes(search.toLowerCase()),
          );
          return {
            ...series,
            all,
            visible,
            next: all.find((item) => !item.unlocked)?.id,
            earned: all.filter((item) => item.unlocked).length,
          };
        })
        .filter((series) => series.visible.length),
    [achievementState.evaluated, category, status, search],
  );
  function showMilestone(achievement) {
    setCategory("all");
    setSearch("");
    setStatus("all");
    setExpanded((old) => new Set([...old, achievement.seriesId]));
    requestAnimationFrame(async () => {
      const medal = document.getElementById(`milestone-${achievement.id}`);
      await moveViewport(medal, { nearest: true });
      medal?.focus({ preventScroll: true });
    });
  }
  if (isLoading)
    return (
      <div className="empty-state" role="status">
        <span className="loading-orbit" aria-label="Loading milestones" />
      </div>
    );
  if (error)
    return (
      <EmptyChapter
        title="Your Milestones Couldn’t Load"
        action={<ActionButton onClick={refetch}>Try Again</ActionButton>}
      />
    );
  if (!character) return <CharacterSetup onSetup={createCharacter} />;
  return (
    <div className="atelier-page milestones-page">
      <ChapterIntro
        eyebrow="Your Trophy Cabinet"
        title="Milestones"
        icon={Trophy}
        number={String(achievementState.unlockedCount).padStart(2, "0")}
      >
        Earn your next medal. Discover a story. Build a collection that’s yours.
      </ChapterIntro>
      <div className="medal-preview-controls">
        <Sparkles size={14} />
        <span>Celebration Preview</span>
        <ChoiceSelect
          aria-label="Celebration preview medal"
          value={previewId}
          onChange={(event) => setPreviewId(event.target.value)}
          options={achievementState.evaluated.map((item) => ({ value: item.id, label: item.name }))}
        />
        <ActionButton
          icon={Sparkles}
          onClick={() => celebrate({ kind: "milestone", ids: [previewId], preview: true })}
        >
          Preview Celebration
        </ActionButton>
      </div>
      <Reveal className="milestone-cabinet">
        <div className="milestone-cabinet-count">
          <strong>
            <AnimatedNumber value={achievementState.unlockedCount} />
            <span className="milestone-total">/{achievementState.totalCount}</span>
          </strong>
          <span>Milestones Unlocked</span>
          <div className="milestone-completion-line">
            <i style={{ "--progress": `${achievementState.completionPercent}%` }} />
          </div>
          <p>{achievementState.completionPercent}% of Your Collection</p>
        </div>
        <div className="milestone-collection-display">
          <span className="atelier-eyebrow">From Your Collection</span>
          <div>
            {newest.map((item) => (
              <Tooltip
                key={item.id}
                content={
                  <>
                    <strong>{item.name}</strong>
                    <br />
                    {item.description}
                  </>
                }
              >
                <button
                  type="button"
                  aria-label={item.name}
                  onClick={() => celebrate({ kind: "milestone", ids: [item.id], preview: true })}
                >
                  <RpgIcon src={item.icon} size={78} />
                </button>
              </Tooltip>
            ))}
          </div>
          <p>Earned milestones stay with you—even when the road changes.</p>
        </div>
      </Reveal>
      {near.length > 0 && (
        <Reveal className="milestone-next">
          <div>
            <p className="atelier-eyebrow">Your Next Unlocks</p>
            <h2>Almost There</h2>
          </div>
          <div>
            {near.map((item) => (
              <Tooltip
                key={item.id}
                content={
                  <>
                    <strong>{item.name}</strong>
                    <br />
                    {item.description}
                    <br />
                    {item.current} / {item.target} · {item.reference || item.rarity}
                  </>
                }
              >
                <button
                  type="button"
                  aria-label={`View ${item.name}: ${item.description}`}
                  onClick={() => showMilestone(item)}
                >
                  <RpgIcon src={item.icon} size={47} />
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.target - item.current} to go</small>
                  </span>
                  <b>{item.percent}%</b>
                </button>
              </Tooltip>
            ))}
          </div>
        </Reveal>
      )}
      <section className="milestone-collection" id="milestone-collection">
        <div className="milestone-toolbar">
          <div className="folio-search">
            <Search size={14} />
            <input
              aria-label="Search milestones"
              placeholder="A story, a milestone, a passage…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <ChoiceSelect
            aria-label="Milestone status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">The Whole Journey</option>
            <option value="earned">Earned</option>
            <option value="open">Still to Discover</option>
          </ChoiceSelect>
        </div>
        <div
          className="folio-tabs milestone-categories"
          role="group"
          aria-label="Milestone categories"
        >
          {ACHIEVEMENT_CATEGORIES.filter((item) => item.id !== "discovery").map((item) => {
            const Icon = categoryIcons[item.id];
            return (
              <button
                key={item.id}
                aria-pressed={category === item.id}
                onClick={() => {
                  setCategory(item.id);
                  setSearch("");
                }}
              >
                <Icon size={13} />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="milestone-ranks" aria-label="Medal distinctions">
          {ACHIEVEMENT_RANKS.map((rank) => (
            <span key={rank.tier} data-tier={rank.tier}>
              <i>{rank.numeral}</i>
              {rank.name}
            </span>
          ))}
        </div>
        {groups.map((series) => {
          const showAll = Boolean(search) || expanded.has(series.id) || status !== "all";
          const firstLocked = series.visible.findIndex((item) => !item.unlocked);
          const start =
            series.id === "stories"
              ? 0
              : Math.max(0, (firstLocked < 0 ? series.visible.length - 1 : firstLocked) - 1);
          const visible = showAll ? series.visible : series.visible.slice(start, start + 4);
          return (
            <Reveal
              key={series.id}
              className={`milestone-thread${series.id === "stories" ? " milestone-thread--stories" : ""}`}
            >
              <header>
                <div>
                  <p className="atelier-eyebrow">
                    {series.id === "stories"
                      ? "A Familiar Story, a New Way to Live It"
                      : "One Step Leads to Another"}
                  </p>
                  <h2>{series.label}</h2>
                </div>
                <span>
                  <strong>{series.earned}</strong> / {series.all.length} Earned
                </span>
              </header>
              <div className="medal-grid">
                {visible.map((item) => (
                  <Medal key={item.id} achievement={item} next={series.next === item.id} />
                ))}
              </div>
              {series.visible.length > 4 && !search.trim() && (
                <button
                  className="milestone-thread-more"
                  aria-expanded={showAll}
                  onClick={async (event) => {
                    const section = event.currentTarget.closest(".milestone-thread");
                    await moveViewport(section.querySelector("header"), { nearest: true });
                    setExpanded((old) => {
                      const next = new Set(old);
                      next.has(series.id) ? next.delete(series.id) : next.add(series.id);
                      return next;
                    });
                  }}
                >
                  {showAll
                    ? "Keep It Compact"
                    : `Explore All ${series.visible.length} ${series.id === "stories" ? "Stories" : "Milestones"}`}
                  <ChevronDown size={14} />
                </button>
              )}
            </Reveal>
          );
        })}
        {!groups.length && (
          <EmptyChapter
            icon={Trophy}
            title="A Different Kind of Discovery"
            action={
              <ActionButton
                className="quiet"
                onClick={() => {
                  setCategory("all");
                  setSearch("");
                  setStatus("all");
                }}
              >
                Clear Filters
              </ActionButton>
            }
          >
            No milestones match these filters.
          </EmptyChapter>
        )}
      </section>
      <footer className="milestone-signoff">
        <p>
          A little faithfulness,
          <br />
          <em>left a little light.</em>
        </p>
        <Link to="/character">Make Your Earned Milestones Part of Your Profile ↗</Link>
      </footer>
    </div>
  );
}
