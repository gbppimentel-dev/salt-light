import test from "node:test";
import assert from "node:assert/strict";
import { addDays, format } from "date-fns";
import { ACHIEVEMENTS, getAchievementState } from "../src/lib/achievements.js";
import { buildStoryProgress } from "../src/lib/achievement-stories.js";
import { EPISODE_ACHIEVEMENTS, STORY_EPISODES } from "../src/lib/story-episodes.js";
import { parsePassage } from "../src/lib/bible-reader.js";
import { BIBLE_BOOKS } from "../src/lib/bible-data.js";
const entry = (bible_verse, day) => ({
  bible_verse,
  date: format(addDays(new Date(2020, 0, 1), day), "yyyy-MM-dd"),
});
test("the original 68 awards remain and the collection reaches beyond a hundred reflections", () => {
  assert.equal(ACHIEVEMENTS.filter((item) => item.icon.endsWith(".png")).length, 68);
  assert.ok(ACHIEVEMENTS.find((item) => item.id === "devotions_total_365"));
  assert.ok(ACHIEVEMENTS.find((item) => item.id === "devotions_total_3650"));
  assert.ok(ACHIEVEMENTS.filter((item) => item.category === "discovery").length >= 200);
  const old = ACHIEVEMENTS.filter((item) => item.icon.endsWith(".png")).map((item) => item.id);
  const state = getAchievementState({ earned_achievements: old, level: 1 });
  assert.equal(state.unlockedCount, 68);
  assert.ok(old.every((id) => state.unlockedIds.includes(id)));
});
test("Noah and the garden require distinct chapter reflections, not repeated copies", () => {
  const garden = buildStoryProgress(
    {},
    [],
    [entry("Genesis 2:1", 0), entry("Genesis 3:1", 1), entry("Genesis 3:1", 1)],
  );
  assert.equal(garden.garden, 2);
  const ark = buildStoryProgress(
    {},
    [],
    [6, 7, 8, 9].map((chapter, index) => entry(`Genesis ${chapter}:1`, index)),
  );
  assert.equal(ark.ark, 4);
  assert.equal(
    buildStoryProgress({}, [], [entry("Genesis 6:1", 0), entry("Genesis 6:1", 1)]).ark,
    1,
  );
});
test("practice-linked Bible discoveries require the matching completion date and type", () => {
  const devotion = entry("Exodus 14:1", 0);
  const boss = { status: "completed", timeframe: "boss_fight", completed_date: devotion.date };
  assert.equal(buildStoryProgress({}, [boss], [devotion]).exodus, 2);
  assert.equal(buildStoryProgress({}, [{ ...boss, timeframe: "daily" }], [devotion]).exodus, 1);
  assert.equal(
    buildStoryProgress({}, [{ ...boss, completed_date: "2020-01-02" }], [devotion]).exodus,
    1,
  );
});
test("a return from a week away and a full-library journey use real saved dates and books", () => {
  assert.equal(buildStoryProgress({}, [], [entry("Jonah 1:1", 0), entry("Jonah 2:1", 7)]).jonah, 1);
  assert.equal(buildStoryProgress({}, [], [entry("Jonah 1:1", 0), entry("Jonah 2:1", 6)]).jonah, 0);
  const all = BIBLE_BOOKS.map((book, index) => entry(`${book.name} 1:1`, index));
  const progress = buildStoryProgress({}, [], all);
  assert.equal(progress.library, 66);
  assert.equal(progress.letters, 13);
});
test("community and equipment discoveries use actual accepted connections and owned items", () => {
  const progress = buildStoryProgress(
    { unlocked_items: ["truth_lantern"], equipped_items: ["a", "b", "c", "d", "e", "f"] },
    [],
    [entry("Luke 24:1", 0), entry("Psalms 119:1", 1), entry("Ephesians 6:1", 2)],
    [{ status: "accepted" }],
  );
  assert.equal(progress.emmaus, 2);
  assert.equal(progress.lamp, 2);
  assert.equal(progress.armour, 2);
  assert.equal(
    buildStoryProgress({}, [], [entry("Luke 24:1", 0)], [{ status: "pending" }]).emmaus,
    1,
  );
});

test("the expanded story collection has distinct IDs and valid canonical chapter references", () => {
  assert.ok(STORY_EPISODES.length >= 200);
  assert.equal(new Set(STORY_EPISODES.map((item) => item.key)).size, STORY_EPISODES.length);
  for (const item of STORY_EPISODES) {
    const passage = parsePassage(`${item.book} ${item.chapter}:1`);
    assert.equal(passage?.book, item.book, item.name);
    assert.equal(passage?.chapter, item.chapter, item.name);
    assert.match(item.challenge, /^(daily|weekly|boss|long|friends|gear|skills|days):[1-9][0-9]*$/);
  }
});
test("David’s stones need both the passage and five completed Boss Quests", () => {
  const medal = EPISODE_ACHIEVEMENTS.find((item) => item.name === "Five Smooth Stones");
  const bosses = Array.from({ length: 5 }, () => ({
    status: "completed",
    timeframe: "boss_fight",
  }));
  assert.equal(buildStoryProgress({}, bosses, [])[medal.criteria.key], 1);
  assert.equal(
    buildStoryProgress({}, bosses.slice(0, 4), [entry("1 Samuel 17:1", 0)])[medal.criteria.key],
    1,
  );
  assert.equal(buildStoryProgress({}, bosses, [entry("1 Samuel 17:1", 0)])[medal.criteria.key], 2);
  assert.equal(
    buildStoryProgress(
      {},
      bosses.map((goal) => ({ ...goal, status: "active" })),
      [entry("1 Samuel 17:1", 0)],
    )[medal.criteria.key],
    1,
  );
});
test("story gear and friendship discoveries cannot be earned with duplicates or pending invitations", () => {
  const gear = EPISODE_ACHIEVEMENTS.find((item) => item.name === "Room in the Ark");
  const friendship = EPISODE_ACHIEVEMENTS.find((item) => item.name === "Where You Go");
  const entries = [entry("Genesis 6:1", 0), entry("Ruth 1:1", 1)];
  const state = buildStoryProgress({ unlocked_items: ["a", "a", "a"] }, [], entries, [
    { status: "pending" },
  ]);
  assert.equal(state[gear.criteria.key], 1);
  assert.equal(state[friendship.criteria.key], 1);
  const actual = buildStoryProgress({ unlocked_items: ["a", "b", "c"] }, [], entries, [
    { status: "accepted" },
  ]);
  assert.equal(actual[gear.criteria.key], 2);
  assert.equal(actual[friendship.criteria.key], 2);
});
