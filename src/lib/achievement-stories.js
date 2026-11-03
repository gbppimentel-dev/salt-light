import { EPISODE_ACHIEVEMENTS, episodeProgress } from "./story-episodes.js";
import {
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  parseISO,
  startOfWeek,
  format,
} from "date-fns";
import { parsePassage } from "./bible-reader.js";
import { BIBLE_BOOKS } from "./bible-data.js";

const definitions = [
  ["creation", "Let There Be Light", "Reflect on Genesis 1.", 1, 1, "Genesis 1:3", "sun"],
  [
    "garden",
    "In the Garden",
    "Reflect on Genesis 2 and 3 on separate days.",
    2,
    2,
    "Genesis 2–3",
    "sprout",
  ],
  [
    "ark",
    "An Ark of Words",
    "Reflect on each of Genesis 6, 7, 8, and 9.",
    4,
    4,
    "Genesis 6–9",
    "ark",
  ],
  [
    "babel",
    "Beyond Babel",
    "Explore seven different books of the Bible in your journal.",
    7,
    3,
    "Genesis 11",
    "tower",
  ],
  [
    "exodus",
    "Through the Sea",
    "Reflect on Exodus 14 and complete a Boss Quest on the same day.",
    2,
    4,
    "Exodus 14",
    "waves",
  ],
  [
    "manna",
    "Daily Bread",
    "Reflect on Exodus 16 and complete seven daily goals.",
    8,
    3,
    "Exodus 16",
    "grain",
  ],
  [
    "jonah",
    "Out of the Deep",
    "Return to your journal after at least seven days away.",
    1,
    2,
    "Jonah 2",
    "fish",
  ],
  [
    "daniel",
    "An Open Window",
    "Save reflections from Daniel on three different days.",
    3,
    3,
    "Daniel 6:10",
    "window",
  ],
  [
    "psalms",
    "A Song for the Road",
    "Reflect on twelve different Psalms.",
    12,
    4,
    "Psalms",
    "music",
  ],
  [
    "wisdom",
    "Thirty-One Gates of Wisdom",
    "Reflect on every chapter of Proverbs.",
    31,
    5,
    "Proverbs 1–31",
    "scroll",
  ],
  [
    "samaritan",
    "Go and Do Likewise",
    "Reflect on Luke 10 and complete a goal on that same day.",
    2,
    3,
    "Luke 10:37",
    "heart",
  ],
  [
    "loaves",
    "Five Loaves, Two Fish",
    "Complete five daily and two weekly goals.",
    7,
    3,
    "Matthew 14:17",
    "loaves",
  ],
  [
    "mustard",
    "A Mustard Seed",
    "Complete a daily goal on seven different days.",
    7,
    2,
    "Matthew 13:31–32",
    "seed",
  ],
  [
    "emmaus",
    "The Road to Emmaus",
    "Reflect on Luke 24 and connect with a friend.",
    2,
    4,
    "Luke 24:13–35",
    "road",
  ],
  [
    "sower",
    "Across Good Ground",
    "Complete at least one goal of all four types.",
    4,
    3,
    "Mark 4",
    "field",
  ],
  [
    "seasons",
    "A Time for Every Season",
    "Save reflections in twelve different calendar months.",
    12,
    5,
    "Ecclesiastes 3:1",
    "seasons",
  ],
  [
    "sabbath",
    "A Quiet Sunday",
    "Save reflections on seven different Sundays.",
    7,
    3,
    "Mark 2:27",
    "rest",
  ],
  [
    "lamp",
    "A Lamp for the Path",
    "Reflect on Psalm 119 and own the Lantern of Truth.",
    2,
    4,
    "Psalm 119:105",
    "lamp",
  ],
  [
    "armour",
    "The Whole Armour",
    "Reflect on Ephesians 6 and fill all six equipment slots.",
    2,
    5,
    "Ephesians 6:11",
    "shield",
  ],
  [
    "letters",
    "Letters for the Journey",
    "Reflect in all thirteen letters traditionally attributed to Paul.",
    13,
    5,
    "Romans–Philemon",
    "letters",
  ],
  [
    "library",
    "From Genesis to Revelation",
    "Reflect in each of the sixty-six books of the Bible.",
    66,
    6,
    "The Whole Library",
    "book",
  ],
  [
    "lighthouse",
    "A City on a Hill",
    "Reach level 50, complete 365 goals, save 365 reflections, and reflect on Matthew 5.",
    4,
    6,
    "Matthew 5:14–16",
    "lighthouse",
  ],
  [
    "fruit",
    "Fruit in Season",
    "Save at least one reflection in nine consecutive calendar weeks.",
    9,
    5,
    "Galatians 5:22–23",
    "fruit",
  ],
];
export const STORY_ACHIEVEMENTS = [
  ...definitions.map(([key, name, description, target, tier, reference, emblem], index) => ({
    id: `story_${key}`,
    name,
    description,
    category: "discovery",
    criteria: { type: "story", key, target, order: index + 1 },
    tier,
    reference,
    emblem,
    icon: `/rpg/v2/achievements/story_${key}.svg`,
  })),
  ...EPISODE_ACHIEVEMENTS,
];

export function buildStoryProgress(character = {}, goals = [], devotions = [], friendships = []) {
  const unique = [
    ...new Map(
      devotions
        .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.date))
        .map((entry) => [entry.date, entry]),
    ).values(),
  ];
  const entries = unique
    .map((entry) => ({ ...entry, passage: parsePassage(entry.bible_verse) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const chapters = (book) =>
    new Set(
      entries.filter((entry) => entry.passage?.book === book).map((entry) => entry.passage.chapter),
    );
  const has = (book, chapter) => chapters(book).has(chapter);
  const completed = goals.filter((goal) => goal.status === "completed");
  const daily = completed.filter((goal) => goal.timeframe === "daily"),
    weekly = completed.filter((goal) => goal.timeframe === "weekly");
  const sameDay = (book, chapter, type) =>
    entries.some(
      (entry) =>
        entry.passage?.book === book &&
        entry.passage.chapter === chapter &&
        completed.some(
          (goal) => goal.completed_date === entry.date && (!type || goal.timeframe === type),
        ),
    );
  const books = new Set(
    entries.filter((entry) => entry.passage).map((entry) => entry.passage.book),
  );
  const paul = [
    "Romans",
    "1 Corinthians",
    "2 Corinthians",
    "Galatians",
    "Ephesians",
    "Philippians",
    "Colossians",
    "1 Thessalonians",
    "2 Thessalonians",
    "1 Timothy",
    "2 Timothy",
    "Titus",
    "Philemon",
  ];
  const weeks = [
    ...new Set(
      entries.map((entry) =>
        format(startOfWeek(parseISO(entry.date), { weekStartsOn: 1 }), "yyyy-MM-dd"),
      ),
    ),
  ].sort();
  let run = 0,
    best = 0;
  weeks.forEach((week, index) => {
    run =
      index &&
      differenceInCalendarWeeks(parseISO(week), parseISO(weeks[index - 1]), { weekStartsOn: 1 }) ===
        1
        ? run + 1
        : 1;
    best = Math.max(best, run);
  });
  const friends = friendships.filter((row) => row.status === "accepted").length;
  return {
    ...episodeProgress({ has, completed, entries, character, friends }),
    creation: Number(has("Genesis", 1)),
    garden: [2, 3].filter((chapter) => has("Genesis", chapter)).length,
    ark: [6, 7, 8, 9].filter((chapter) => has("Genesis", chapter)).length,
    babel: books.size,
    exodus: sameDay("Exodus", 14, "boss_fight") ? 2 : Number(has("Exodus", 14)),
    manna: Number(has("Exodus", 16)) + Math.min(7, daily.length),
    jonah: Number(
      entries.some(
        (entry, index) =>
          index &&
          differenceInCalendarDays(parseISO(entry.date), parseISO(entries[index - 1].date)) >= 7,
      ),
    ),
    daniel: entries.filter((entry) => entry.passage?.book === "Daniel").length,
    psalms: chapters("Psalms").size,
    wisdom: chapters("Proverbs").size,
    samaritan: sameDay("Luke", 10) ? 2 : Number(has("Luke", 10)),
    loaves: Math.min(5, daily.length) + Math.min(2, weekly.length),
    mustard: new Set(daily.map((goal) => goal.completed_date).filter(Boolean)).size,
    emmaus: Number(has("Luke", 24)) + Number(friends > 0),
    sower: new Set(
      completed
        .map((goal) => goal.timeframe)
        .filter((scope) => ["daily", "weekly", "long_term", "boss_fight"].includes(scope)),
    ).size,
    seasons: new Set(entries.map((entry) => entry.date.slice(0, 7))).size,
    sabbath: entries.filter((entry) => parseISO(entry.date).getDay() === 0).length,
    lamp:
      Number(has("Psalms", 119)) +
      Number((character.unlocked_items || []).includes("truth_lantern")),
    armour: Number(has("Ephesians", 6)) + Number(new Set(character.equipped_items || []).size >= 6),
    letters: paul.filter((book) => books.has(book)).length,
    library: Math.min(BIBLE_BOOKS.length, books.size),
    lighthouse:
      Number((character.level || 1) >= 50) +
      Number((character.goals_completed || 0) >= 365) +
      Number(entries.length >= 365) +
      Number(has("Matthew", 5)),
    fruit: best,
  };
}
