import { addDays, format, startOfWeek } from "date-fns";

export function getWeekRhythm(today, devotions = []) {
  const start = startOfWeek(today, { weekStartsOn: 1 });
  const todayKey = format(today, "yyyy-MM-dd");
  const completed = new Set(devotions.map((entry) => entry.date));
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(start, index);
    const date = format(day, "yyyy-MM-dd");
    return {
      date,
      letter: format(day, "EEEEE"),
      label: format(day, "EEEE, MMMM d"),
      today: date === todayKey,
      completed: completed.has(date),
    };
  });
}
