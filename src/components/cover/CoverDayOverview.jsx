import VerseCard from "@/components/dashboard/VerseCard";
import RpgIcon from "@/components/character/RpgIcon";
import { getJobById } from "@/lib/game-data";
import { ArrowUpRight, BookOpen, ChevronDown, Flame, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function CoverDayOverview({ groups, character, levelInfo, streak, date }) {
  const job = getJobById(character.current_job);
  return (
    <div className="cover-day-overview">
      <div className="cover-day-status">
        <a href="#today-agenda" className="cover-day-progress">
          <span className="cover-progress-dial" style={{ "--progress": `${groups.progress}%` }}>
            <strong>
              {groups.completed}
              <small>/{groups.total}</small>
            </strong>
          </span>
          <span>
            <b>Today’s Goals</b>
            <small>
              {groups.total ? `${groups.remaining} left today` : "Make room for a small win"}
            </small>
          </span>
        </a>
        <Link
          to="/character"
          className="cover-day-character"
          aria-label={`Level ${levelInfo.level} ${job.name}. Open your journey`}
        >
          <RpgIcon src={job.icon} size={36} eager />
          <span>
            <b>{job.name}</b>
            <small>
              Level {levelInfo.level} <ArrowUpRight size={11} />
            </small>
          </span>
        </Link>
      </div>
      <div className="cover-day-resources">
        <span>
          <Flame size={13} /> {streak} day streak
        </span>
        <span>
          <Sparkles size={13} /> {(character.faith || 0).toLocaleString()} Faith
        </span>
      </div>
      <details className="cover-daily-reading">
        <summary>
          <BookOpen size={16} />
          <span>Verse of the Day</span>
          <ChevronDown size={16} />
        </summary>
        <VerseCard date={date} />
      </details>
    </div>
  );
}
