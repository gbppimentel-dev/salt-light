import test from "node:test";
import assert from "node:assert/strict";
import { getWeekRhythm } from "../src/lib/week-rhythm.js";

test("the header week starts on Monday and marks Sunday in the same week", () => {
  const days = getWeekRhythm(new Date(2026, 10, 8, 23, 59));
  assert.deepEqual(
    days.map((day) => day.date),
    [
      "2026-11-02",
      "2026-11-03",
      "2026-11-04",
      "2026-11-05",
      "2026-11-06",
      "2026-11-07",
      "2026-11-08",
    ],
  );
  assert.equal(days.filter((day) => day.today).length, 1);
  assert.equal(days[6].today, true);
});

test("devotion markers deduplicate dates and exclude entries outside the current week", () => {
  const days = getWeekRhythm(new Date(2026, 10, 4), [
    { date: "2026-11-02" },
    { date: "2026-11-02" },
    { date: "2026-11-04" },
    { date: "2026-11-01" },
    { date: "2026-11-09" },
  ]);
  assert.deepEqual(
    days.filter((day) => day.completed).map((day) => day.date),
    ["2026-11-02", "2026-11-04"],
  );
  assert.equal(days[2].today && days[2].completed, true);
});

test("the local week crosses year boundaries without dropping dates", () => {
  const days = getWeekRhythm(new Date(2027, 0, 1, 0, 1));
  assert.equal(days[0].date, "2026-12-28");
  assert.equal(days[6].date, "2027-01-03");
  assert.equal(days.find((day) => day.today).date, "2027-01-01");
  assert.ok(days.every((day) => !day.completed));
});

test("moving into a new local week replaces the seven markers", () => {
  const sunday = getWeekRhythm(new Date(2026, 10, 8, 23, 59));
  const monday = getWeekRhythm(new Date(2026, 10, 9, 0, 0));
  assert.equal(sunday[6].today, true);
  assert.equal(monday[0].today, true);
  assert.ok(monday.every((day) => !sunday.some((previous) => previous.date === day.date)));
});
