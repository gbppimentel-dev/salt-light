import LandingScene from "@/components/landing/LandingScene";
import VerseCard from "@/components/dashboard/VerseCard";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";
import { ArrowDown, ArrowUpRight, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import { Link } from "react-router-dom";

export default function DayOverview({ atmosphere, groups, date }) {
  const DayIcon =
    atmosphere.period === "night"
      ? Moon
      : atmosphere.period === "morning"
        ? Sunrise
        : atmosphere.period === "evening"
          ? Sunset
          : Sun;
  return (
    <div className="day-overview">
      <section
        className="day-scene-card"
        data-period={atmosphere.period}
        aria-labelledby="daily-focus-heading"
      >
        <div className="day-scene-copy">
          <p className="eyebrow">
            <DayIcon size={13} /> A LITTLE MORE FAITH
          </p>
          <h2 id="daily-focus-heading">
            Put your faith<em>into practice.</em>
          </h2>
          <Link to="/goals" className="day-scene-action">
            <span className="day-action-icon">
              <ArrowUpRight size={17} />
            </span>
            <span>Find Your Next Step</span>
          </Link>
        </div>
        <LandingScene period={atmosphere.period} skyHeight={atmosphere.skyHeight} />
      </section>
      <section className="day-progress-card" aria-labelledby="today-progress-heading">
        <h2 id="today-progress-heading" className="sr-only">
          Today’s progress
        </h2>
        <div
          className="day-progress-ring"
          role="progressbar"
          aria-label="Today’s goal progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={groups.progress}
          aria-valuetext={
            groups.total
              ? `${groups.completed} of ${groups.total} goals scheduled for today complete`
              : "No goals scheduled for today"
          }
        >
          <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <circle cx="60" cy="60" r="52" className="day-ring-track" strokeWidth="3" />
            <circle
              cx="60"
              cy="60"
              r="52"
              className="day-ring-value"
              strokeWidth="3"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - groups.progress}
              style={{ "--goal-offset": 100 - groups.progress }}
              strokeLinecap="round"
            />
            <circle
              cx="60"
              cy="60"
              r="43"
              className="day-ring-orbit"
              strokeWidth="0.6"
              strokeDasharray="1 7"
            />
          </svg>
          <span aria-hidden="true">
            <span className="day-progress-number">
              {groups.total ? (
                <>
                  <AnimatedNumber value={groups.progress} delay={0.45} />
                  <i>%</i>
                </>
              ) : (
                "—"
              )}
            </span>
            <small>
              {groups.total ? `${groups.completed} of ${groups.total} done` : "No goals today"}
            </small>
          </span>
        </div>
        <a href="#today-agenda" className="day-progress-link">
          {groups.total
            ? groups.remaining
              ? `${groups.remaining} left today`
              : "All done today"
            : "Plan your day"}
          <ArrowDown size={13} />
        </a>
      </section>
      <VerseCard date={date} />
    </div>
  );
}
