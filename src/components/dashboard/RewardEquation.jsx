import { Sparkles, Zap } from "lucide-react";
import RpgIcon from "@/components/character/RpgIcon";
import { EQUIPMENT, JOB_TREE, SKILLS } from "@/lib/game-data";
import "@/styles/reward-equation.css";

export default function RewardEquation({ reward, unit = "XP", recorded = false }) {
  if (!reward) return null;
  const Icon = unit === "Faith" ? Sparkles : Zap;
  const flat = reward.terms
    .filter((term) => !term.percent)
    .reduce((sum, term) => sum + term.amount, 0);
  const percent = reward.terms
    .filter((term) => term.percent)
    .reduce((sum, term) => sum + term.amount, 0);
  return (
    <div className="reward-equation" data-unit={unit} aria-label={`${reward.total} ${unit}`}>
      <div className="reward-equation-summary">
        <span>
          <Icon size={13} />
          {unit}
        </span>
        <strong>
          {reward.total}
          <small>Total</small>
        </strong>
      </div>
      <div className="reward-equation-detail">
        <div className="reward-equation-terms">
          <span className="reward-term reward-term-base">
            <span>{recorded || reward.recorded ? "Recorded" : "Base"}</span>
            <strong>{reward.base}</strong>
          </span>
          {reward.terms.map((term, index) => {
            const source = [...JOB_TREE, ...SKILLS, ...EQUIPMENT].find(
              (item) => item.name === term.source,
            );
            return (
              <span key={index} className="reward-term">
                <i aria-hidden="true">+</i>
                {source && <RpgIcon src={source.icon} size={24} />}
                <span>
                  {term.source}
                  <small>{term.kind}</small>
                </span>
                <strong>
                  {term.amount}
                  {term.percent ? "%" : ""}
                </strong>
              </span>
            );
          })}
          <span className="reward-equation-result">
            <span aria-hidden="true">=</span>
            <b>
              {reward.total}
              <small>{unit}</small>
            </b>
          </span>
        </div>
        {percent > 0 && (
          <p className="reward-rounding">
            ({reward.base} base + {flat} flat) × {(1 + percent / 100).toFixed(2)} = {reward.total},
            rounded
          </p>
        )}
      </div>
    </div>
  );
}
