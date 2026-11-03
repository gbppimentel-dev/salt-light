import test from "node:test";
import assert from "node:assert/strict";
import { devotionStreak, previewDevotionReward } from "../src/lib/devotion.js";
import { parsePassage, passageId } from "../src/lib/bible-reader.js";
import { BIBLE_BOOKS } from "../src/lib/bible-data.js";
import { DAILY_VERSES } from "../src/lib/daily-verses.js";
const now = new Date(2026, 10, 3, 12),
  entry = (date, streak_day) => ({ date, streak_day, bible_verse: "Psalms 23:1-3" });
const shield = { equipped_items: ["iron_shield"] };
test("shield protection bridges one missed date without manufacturing a reflection", () => {
  const entries = [entry("2026-10-31", 1), entry("2026-11-01", 2)];
  assert.equal(devotionStreak(entries, null, now).current, 0);
  const protectedState = devotionStreak(entries, shield, now);
  assert.equal(protectedState.current, 2);
  assert.equal(protectedState.entries, 2);
  assert.equal(protectedState.protectedGap, true);
  const reward = previewDevotionReward(entries, shield, now);
  assert.equal(reward.day, 3);
  assert.equal(reward.xp.base, 30);
  assert.equal(reward.faith.base, 14);
});
test("longer gaps restart the streak even with multiple protective effects", () => {
  assert.equal(
    devotionStreak(
      [entry("2026-10-31", 5)],
      { ...shield, current_job: "knight", unlocked_skills: ["sk_guard"] },
      now,
    ).current,
    0,
  );
});
test("protection from a vocation or learned Guardian skill works without a shield", () => {
  const entries = [entry("2026-11-01", 2)];
  assert.equal(devotionStreak(entries, { current_job: "knight" }, now).current, 2);
  assert.equal(
    devotionStreak(entries, { current_job: "seeker", unlocked_skills: ["sk_guard"] }, now).current,
    2,
  );
});
test("saved protected streak progress survives unequipping and future or duplicate dates do not inflate it", () => {
  const entries = [
    entry("2026-11-01", 2),
    entry("2026-11-03", 3),
    entry("2026-11-03", 3),
    entry("2026-11-20", 99),
  ];
  const result = devotionStreak(entries, null, new Date(2026, 10, 4, 10));
  assert.equal(result.current, 3);
  assert.equal(result.longest, 3);
  assert.equal(result.entries, 2);
});
test("a returning Phoenix Cape bonus is only for a genuinely broken streak", () => {
  const char = { equipped_items: ["phoenix_cape"] };
  assert.equal(previewDevotionReward([entry("2026-10-20", 7)], char, now).xp.total, 30);
  assert.equal(previewDevotionReward([entry("2026-11-02", 1)], char, now).xp.total, 25);
});
test("weekly SP is awarded only on the first new reflection of the week", () => {
  const char = { equipped_items: ["sacred_scripture"], total_xp: 0 };
  assert.equal(previewDevotionReward([], char, now).sp.total, 1);
  assert.equal(previewDevotionReward([entry("2026-11-02", 1)], char, now).sp.total, 0);
});
test("passage references normalize Psalm and validate chapter and verse bounds", () => {
  assert.equal(parsePassage("Psalm 23:1-3").reference, "Psalms 23:1-3");
  assert.equal(passageId("1 Corinthians 13:4-7"), "1CO.13.4-1CO.13.7");
  assert.equal(passageId("Revelation 22:21"), "REV.22.21");
  for (const value of ["Psalms 151:1", "John 3:99", "Genesis 0:1", "Luke 10:7-3", "NoBook 1:1"])
    assert.equal(parsePassage(value), null, value);
});
test("all 66 books retain complete chapter bounds and every daily verse is selectable", () => {
  assert.equal(BIBLE_BOOKS.length, 66);
  assert.equal(
    BIBLE_BOOKS.reduce((total, book) => total + book.chapters.length, 0),
    1189,
  );
  assert.equal(BIBLE_BOOKS.find((book) => book.name === "Leviticus").chapters.length, 27);
  assert.equal(BIBLE_BOOKS.find((book) => book.name === "Psalms").chapters.length, 150);
  assert.equal(parsePassage("Psalm 119:176").end, 176);
  for (const verse of DAILY_VERSES)
    assert.ok(
      parsePassage(verse.attribution.replace(/\s*(?:·\s*WEB|\(WEB\))$/, "")),
      verse.attribution,
    );
});
