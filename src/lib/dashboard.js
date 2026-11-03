import { endOfWeek, format, startOfWeek } from "date-fns";

export function getDashboardGoals(goals, date = new Date()) {
  const today = format(date, "yyyy-MM-dd");
  const weekStart = format(startOfWeek(date, { weekStartsOn: 0 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(date, { weekStartsOn: 0 }), "yyyy-MM-dd");
  const relevant = goals.filter((goal) => ["active", "completed"].includes(goal.status));
  const scheduled = relevant.filter(
    (goal) => goal.timeframe !== "weekly" && goal.due_date === today,
  );
  const completed = scheduled.filter((goal) => goal.status === "completed").length;
  const weekly = relevant.filter(
    (goal) => goal.timeframe === "weekly" && goal.due_date >= weekStart && goal.due_date <= weekEnd,
  );
  const earlier = relevant.filter(
    (goal) =>
      goal.status === "active" &&
      goal.due_date &&
      goal.due_date < (goal.timeframe === "weekly" ? weekStart : today),
  );
  const anytime = relevant.filter((goal) => goal.status === "active" && !goal.due_date);
  const sort = (items) =>
    [...items].sort(
      (a, b) =>
        Number(a.status === "completed") - Number(b.status === "completed") ||
        (a.due_date || "").localeCompare(b.due_date || "") ||
        a.title.localeCompare(b.title),
    );
  return {
    today: sort(scheduled),
    weekly: sort(weekly),
    earlier: sort(earlier),
    anytime: sort(anytime),
    completed,
    total: scheduled.length,
    progress: scheduled.length ? Math.round((completed / scheduled.length) * 100) : 0,
    remaining: scheduled.length - completed,
    active: relevant.filter((goal) => goal.status === "active").length,
  };
}

export function getDayAtmosphere(date = new Date()) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const greeting =
    hour < 5
      ? "Good evening"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const period =
    hour < 6 || hour >= 20 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const daylight = Math.min(1, Math.max(0, (hour - 6) / 13));
  return {
    greeting,
    period,
    skyHeight: period === "night" ? 34 : 16 + Math.sin(daylight * Math.PI) * 20,
  };
}
