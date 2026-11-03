import RpgIcon from "@/components/character/RpgIcon";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";
import { getJobById } from "@/lib/game-data";
import { ArrowUpRight, Flame, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function JourneySnapshot({ character, levelInfo, streak }) {
  const job = getJobById(character.current_job);
  const progress =
    levelInfo.neededXP > 0 ? Math.min(1, Math.max(0, levelInfo.currentXP / levelInfo.neededXP)) : 0;
  const remaining = Math.max(0, levelInfo.neededXP - levelInfo.currentXP);
  return (
    <section className="journey-snapshot" aria-labelledby="journey-heading">
      <div className="journey-identity">
        <Link
          to="/character"
          className="journey-level-token"
          aria-label={`Level ${levelInfo.level}. Open your character`}
        >
          <svg className="level-token-art" viewBox="0 0 100 120" fill="none" aria-hidden="true">
            <path d="M25 65h24l-7 48-10-10-14 4Z" fill="#b89959" />
            <path d="M51 65h24l8 42-14-4-10 10Z" fill="#c6a66c" />
            <path
              d="M50 7c5 0 8 4 12 5s9-1 13 2 3 8 6 11 8 5 9 10-3 9-3 14 4 9 3 14-6 6-9 10-2 9-6 12-9 1-13 2-7 5-12 5-8-4-12-5-9 1-13-2-3-8-6-12-8-5-9-10 3-9 3-14-4-9-3-14 6-7 9-10 2-8 6-11 9-1 13-2 7-5 12-5Z"
              fill="currentColor"
            />
            <circle cx="50" cy="49" r="31" stroke="#284b39" strokeOpacity=".23" />
          </svg>
          <span className="level-token-copy">
            <small>Level</small>
            <strong>
              <AnimatedNumber value={levelInfo.level} delay={0.35} />
            </strong>
          </span>
        </Link>
        <div className="snapshot-heading">
          <p className="eyebrow">Current Job</p>
          <h2 id="journey-heading">
            <Link to="/character">
              <RpgIcon src={job.icon} size={42} eager />
              <span>{job.name}</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </h2>
        </div>
      </div>
      <div className="journey-route" style={{ "--xp-progress": progress }}>
        <div className="journey-xp-heading">
          <span>Experience</span>
          <span className="journey-next-level">
            Lv {levelInfo.level + 1}
            <ArrowUpRight size={12} aria-hidden="true" />
          </span>
        </div>
        <p className="journey-xp-total">
          <strong>
            <AnimatedNumber value={levelInfo.currentXP} delay={0.5} />
          </strong>
          <span>/ {levelInfo.neededXP.toLocaleString()} XP</span>
        </p>
        <div
          className="journey-xp-track"
          role="progressbar"
          aria-label="Experience toward next level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-valuetext={`${levelInfo.currentXP} of ${levelInfo.neededXP} XP`}
        >
          <div className="journey-xp-fill" />
          <div className="journey-xp-ticks" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <span className="journey-xp-endpoint" aria-hidden="true" />
        </div>
        <p className="snapshot-next">
          {remaining.toLocaleString()} XP to level {levelInfo.level + 1}
        </p>
      </div>
      <dl className="snapshot-metrics">
        <div className="snapshot-streak">
          <dt>
            <Flame size={16} aria-hidden="true" /> Day Streak
          </dt>
          <dd>
            <AnimatedNumber value={streak} delay={0.6} />
          </dd>
          <div className="streak-embers" aria-hidden="true">
            {Array.from({ length: 7 }, (_, index) => (
              <i key={index} data-lit={index < Math.min(streak, 7)} style={{ "--ember": index }} />
            ))}
          </div>
        </div>
        <div className="snapshot-faith">
          <dt>
            <Sparkles size={16} aria-hidden="true" /> Current Faith
          </dt>
          <dd>
            <AnimatedNumber value={character.faith || 0} delay={0.65} />
          </dd>
          <span className="faith-rays" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </dl>
    </section>
  );
}
