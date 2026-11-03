import test from "node:test";
import assert from "node:assert/strict";
import {
  DAILY_MESSAGES,
  getDailyMessage,
  getNextLocalMidnight,
  getDailyQuoteParts,
} from "../src/lib/daily-messages.js";

test("the welcome reading stays the same throughout a local calendar day", () => {
  const morning = new Date(2026, 10, 2, 0, 0, 1);
  const evening = new Date(2026, 10, 2, 23, 59, 59);
  assert.equal(getDailyMessage(morning), getDailyMessage(evening));
});

test("all 365 daily selections preserve their text and keep a complete ending together", () => {
  const seen = new Set();
  for (let day = 0; day < 365; day++) {
    const message = getDailyMessage(new Date(2026, 10, 2 + day));
    const { prefix, ending } = getDailyQuoteParts(message.text);
    const words = message.text.split(/\s+/u);
    assert.equal(`${prefix}${ending}`, `“${message.text}”`, message.id);
    assert.equal(ending, `${words.slice(-3).join(" ")}”`, message.id);
    assert.equal(ending.split(/\s+/u).length, Math.min(3, words.length), message.id);
    seen.add(message.id);
  }
  assert.equal(seen.size, DAILY_MESSAGES.length);
});

test("short readings and their closing quotation mark stay together", () => {
  assert.deepEqual(getDailyQuoteParts("Keep going."), {
    prefix: "“",
    ending: "Keep going.”",
  });
  const parts = getDailyQuoteParts("I can do all things through Christ who strengthens me.");
  assert.equal(parts.ending, "who strengthens me.”");
});

test("daily readings change at midnight without consecutive repeats across shuffled cycles", () => {
  const seen = new Set();
  let previous;
  for (let day = 0; day < 1096; day++) {
    const reading = getDailyMessage(new Date(2025, 0, 1 + day));
    assert.notEqual(reading.id, previous);
    seen.add(reading.id);
    previous = reading.id;
  }
  assert.equal(seen.size, DAILY_MESSAGES.length);
});

test("every reading is short, attributed, source-linked, and uniquely identified", () => {
  assert.equal(new Set(DAILY_MESSAGES.map(({ id }) => id)).size, DAILY_MESSAGES.length);
  assert.ok(DAILY_MESSAGES.some(({ work }) => work === "World English Bible"));
  assert.ok(DAILY_MESSAGES.some(({ work }) => work !== "World English Bible"));
  for (const reading of DAILY_MESSAGES) {
    assert.ok(reading.text.length > 0 && reading.text.length <= 110, reading.id);
    assert.ok(reading.attribution && reading.work, reading.id);
    assert.equal(new URL(reading.source).protocol, "https:", reading.id);
  }
});

test("the next refresh follows local midnight across month, year, leap-day, and DST boundaries", () => {
  for (const date of [
    new Date(2026, 0, 31, 23, 59),
    new Date(2026, 11, 31, 23, 59),
    new Date(2028, 1, 28, 12),
    new Date(2026, 2, 8, 0, 30),
    new Date(2026, 10, 1, 0, 30),
  ]) {
    const midnight = getNextLocalMidnight(date);
    const expected = new Date(date);
    expected.setDate(expected.getDate() + 1);
    assert.equal(midnight.getFullYear(), expected.getFullYear());
    assert.equal(midnight.getMonth(), expected.getMonth());
    assert.equal(midnight.getDate(), expected.getDate());
    assert.equal(midnight.getHours(), 0);
    assert.equal(midnight.getMinutes(), 0);
    assert.ok(midnight.getTime() > date.getTime());
  }
});
