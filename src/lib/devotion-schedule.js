import { parsePassage } from "./bible-reader.js";

// Add each new church poster here. Day 1 is the first reading; keep previous months.
export const CHURCH_DEVOTION_PLANS = {
  "2026-11": {
    title: "The Thing Called Life",
    church: "LifeCity Church of Christ",
    poster: "/reading-plans/2026-11.png",
    readings: [
      "1 Peter 3:13-17",
      "1 Peter 3:18-22",
      "1 Peter 4:1-6",
      "1 Peter 4:7-11",
      "1 Peter 4:12-19",
      "1 Peter 5:1-4",
      "1 Peter 5:6-14",
      "2 Peter 1:1-4",
      "2 Peter 1:5-11",
      "2 Peter 1:12-21",
      "2 Peter 2:1-3",
      "2 Peter 2:4-9",
      "2 Peter 2:10-16",
      "2 Peter 2:17-22",
      "2 Peter 3:1-7",
      // The church poster repeats chapter 2 here; chapter 3 was confirmed by the owner.
      "2 Peter 3:8-13",
      "2 Peter 3:14-18",
      "1 John 1:1-4",
      "1 John 1:5-10",
      "1 John 2:1-6",
      "1 John 2:7-11",
      "1 John 2:12-14",
      "1 John 2:15-17",
      "1 John 2:18-23",
      "1 John 2:24-29",
      "1 John 3:1-6",
      "1 John 3:7-10",
      "1 John 3:11-17",
      "1 John 3:18-24",
      "1 John 4:1-6",
    ],
  },
};

export function getChurchReading(date = new Date()) {
  const key =
    typeof date === "string"
      ? date
      : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const plan = CHURCH_DEVOTION_PLANS[key.slice(0, 7)];
  const day = Number(key.slice(8));
  const reading = plan?.readings[day - 1];
  const passage = reading && parsePassage(reading);
  return passage
    ? {
        ...passage,
        date: key,
        day,
        month: key.slice(0, 7),
        monthLabel: new Date(`${key.slice(0, 7)}-01T00:00:00`).toLocaleDateString("en", {
          month: "long",
        }),
        title: plan.title,
        church: plan.church,
        poster: plan.poster,
      }
    : null;
}

export function initialDevotionReading({
  scheduled,
  initialVerse = "",
  draft = {},
  editing = false,
}) {
  const defaultPassage = parsePassage(initialVerse) || parsePassage("Psalms 23:1-3");
  const custom =
    editing ||
    !scheduled ||
    Boolean(
      draft.customPassage ??
      (draft.notes && draft.verse && parsePassage(draft.verse)?.reference !== scheduled.reference),
    );
  return {
    passage: custom ? parsePassage(draft.verse || initialVerse) || defaultPassage : scheduled,
    custom,
  };
}
