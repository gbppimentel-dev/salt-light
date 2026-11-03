import { addDays, endOfWeek, format, startOfWeek } from "date-fns";

export const GOAL_SCOPES = [
  { id: "daily", label: "Daily", caption: "One Small Step" },
  { id: "weekly", label: "Weekly", caption: "A Little Momentum" },
  { id: "long_term", label: "Long Term", caption: "Something Worth Building" },
  { id: "boss_fight", label: "Boss Quest", caption: "Meet a Bigger Challenge" },
];
export function copyDates(preset, date = new Date()) {
  if (preset === "tomorrow") return [format(addDays(date, 1), "yyyy-MM-dd")];
  if (preset === "next-week") {
    const monday = addDays(startOfWeek(date, { weekStartsOn: 1 }), 7);
    return Array.from({ length: 5 }, (_, i) => format(addDays(monday, i), "yyyy-MM-dd"));
  }
  if (preset === "rest-of-week") {
    const end = endOfWeek(date, { weekStartsOn: 1 });
    const days = [];
    for (let cursor = addDays(date, 1); cursor <= end; cursor = addDays(cursor, 1))
      days.push(format(cursor, "yyyy-MM-dd"));
    return days;
  }
  return [];
}
export const DEFAULT_PRESETS = [
  {
    id: "word",
    title: "Spend ten minutes in the Word",
    description: "Read slowly. Carry one thought into the day.",
    timeframe: "daily",
  },
  {
    id: "walk",
    title: "Take a walk outside",
    description: "Make a little room to breathe.",
    timeframe: "daily",
  },
  {
    id: "kindness",
    title: "Encourage someone today",
    description: "A message, a call, a small act of kindness.",
    timeframe: "daily",
  },
];
export function samePlannedGoal(a, b) {
  return (
    a.title === b.title &&
    (a.description || "") === (b.description || "") &&
    a.timeframe === b.timeframe &&
    a.due_date === b.due_date
  );
}
