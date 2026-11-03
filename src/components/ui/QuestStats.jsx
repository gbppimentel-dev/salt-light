import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import RpgIcon from "@/components/character/RpgIcon";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";

export default function QuestStats({ items }) {
  return (
    <div className="quest-stats">
      {items.map((item, index) => {
        const Tag = item.to ? Link : "div";
        return (
          <Tag
            key={item.label}
            to={item.to}
            className="quest-stat"
            data-tone={item.tone}
            style={{ "--stat-order": index }}
          >
            <div className="quest-stat-copy">
              <span>{item.label}</span>
              <strong>
                <AnimatedNumber value={item.value} />
                {item.unit && <small>{item.unit}</small>}
              </strong>
              <p>
                <span>{item.detail}</span>
                {item.to && <ArrowUpRight size={12} />}
              </p>
            </div>
            <div className="quest-stat-art">
              <i />
              <RpgIcon src={item.art} size={67} />
            </div>
          </Tag>
        );
      })}
    </div>
  );
}
