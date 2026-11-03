import test from "node:test";
import assert from "node:assert/strict";
import {
  shuffleVerse,
  DAILY_VERSES,
  getDailyVerse,
  restoreVerseState,
  verseStorageKey,
} from "../src/lib/daily-verses.js";

const today = new Date(2026, 10, 2, 15);
const tomorrow = new Date(2026, 10, 3, 0);

test("every daily verse has a source and consecutive days differ across a full year", () => {
  assert.ok(DAILY_VERSES.length >= 12);
  assert.ok(
    DAILY_VERSES.every(
      (verse) =>
        verse.text && verse.source.startsWith("https://") && verse.attribution.includes("WEB"),
    ),
  );
  let previous;
  for (let day = 0; day < 365; day++) {
    const verse = getDailyVerse(new Date(2026, 0, 1 + day));
    assert.notEqual(verse.id, previous);
    previous = verse.id;
  }
});

test("the automatic verse advances at local midnight", () => {
  const state = restoreVerseState(null, today);
  const next = restoreVerseState(JSON.parse(JSON.stringify(state)), tomorrow);
  assert.equal(next.verseId, getDailyVerse(tomorrow).id);
  assert.notEqual(state.verseId, next.verseId);
  assert.equal(next.day, "2026-11-03");
});

test("a shuffle survives reload and logout for the rest of the same day", () => {
  const initial = restoreVerseState(null, today);
  const saved = shuffleVerse(initial, today, 0.4);
  assert.notEqual(initial.verseId, saved.verseId);
  const storage = new Map([[verseStorageKey("account-a"), JSON.stringify(saved)]]);
  const signedInAgain = restoreVerseState(
    JSON.parse(storage.get(verseStorageKey("account-a"))),
    new Date(2026, 10, 2, 23, 59),
  );
  assert.deepEqual(signedInAgain, saved);
  assert.equal(
    restoreVerseState(storage.get(verseStorageKey("account-b")), today).verseId,
    initial.verseId,
  );
});

test("a shuffled selection expires at midnight even when the user has been logged out", () => {
  const saved = shuffleVerse(restoreVerseState(null, today), today, 0.6);
  const next = restoreVerseState(JSON.parse(JSON.stringify(saved)), tomorrow);
  assert.deepEqual(next, restoreVerseState(null, tomorrow));
});

test("an old saved selection migrates for the current day without carrying history forward", () => {
  const verseId = DAILY_VERSES[0].id;
  const previous = {
    version: 1,
    history: [DAILY_VERSES[1].id, verseId],
    index: 1,
    mode: "saved",
    day: "2026-11-02",
  };
  assert.deepEqual(restoreVerseState(previous, today), { version: 2, verseId, day: "2026-11-02" });
  assert.deepEqual(restoreVerseState(previous, tomorrow), restoreVerseState(null, tomorrow));
});

test("shuffle excludes the current selection and handles random boundaries", () => {
  let state = restoreVerseState(null, today);
  for (const random of [0, 1, -2, 2, NaN, Infinity, 0.2, 0.6]) {
    const next = shuffleVerse(state, today, random);
    assert.notEqual(next.verseId, state.verseId);
    assert.ok(DAILY_VERSES.some((verse) => verse.id === next.verseId));
    state = next;
  }
});

test("shuffling across midnight starts from the new day's verse", () => {
  const old = shuffleVerse(restoreVerseState(null, today), today, 0.5);
  const next = shuffleVerse(old, tomorrow, 0.5);
  assert.equal(next.day, "2026-11-03");
  assert.notEqual(next.verseId, getDailyVerse(tomorrow).id);
});

test("invalid stored selections recover to today's verse", () => {
  for (const raw of [
    null,
    {},
    "broken",
    { version: 2, verseId: "missing", day: "2026-11-02" },
    { version: 2, verseId: DAILY_VERSES[0].id, day: "bad" },
    { version: 1, history: [], index: -1, day: "2026-11-02" },
  ]) {
    assert.deepEqual(restoreVerseState(raw, today), restoreVerseState(null, today));
  }
});
