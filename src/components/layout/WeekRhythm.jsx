import db from "@/api/db";
import useLocalDate from "@/hooks/useLocalDate";
import { getWeekRhythm } from "@/lib/week-rhythm";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import Tooltip from "@/components/ui/tooltip";

export default function WeekRhythm() {
  const today = useLocalDate();
  const {
    data: devotions = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: ["devotions"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Devotion.filter({ user_id: user.id });
    },
  });
  const days = getWeekRhythm(today, devotions);
  const count = days.filter((day) => day.completed).length;
  const summary = isPending
    ? "Loading this week’s devotions"
    : isError
      ? "Open your devotion journal"
      : `${count} of 7 devotions this week`;

  return (
    <nav className="header-rhythm" aria-label="This week’s devotions">
      <Tooltip content={`${format(today, "EEEE, MMMM d")} · ${summary}`}>
        <Link to="/devotion" aria-label={`${format(today, "EEEE, MMMM d")}. ${summary}`}>
          <time className="header-date" dateTime={format(today, "yyyy-MM-dd")}>
            <span>{format(today, "MMM")}</span>
            <strong>{format(today, "dd")}</strong>
          </time>
        </Link>
      </Tooltip>
      <span className="header-week">
        {days.map((day) => (
          <Tooltip
            key={day.date}
            content={`${day.label} · ${day.completed ? "Devotion complete" : "No devotion yet"}`}
          >
            <Link
              to="/devotion"
              className={`header-day ${day.today ? "is-today" : ""} ${day.completed ? "is-complete" : ""}`}
              aria-label={`${day.label}: ${day.completed ? "devotion complete" : "no devotion yet"}`}
              aria-current={day.today ? "date" : undefined}
            >
              <span>{day.letter}</span>
              <i>{day.completed && <Check size={9} strokeWidth={2.5} />}</i>
            </Link>
          </Tooltip>
        ))}
      </span>
    </nav>
  );
}
