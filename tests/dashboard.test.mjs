import test from "node:test";
import assert from "node:assert/strict";
import { getDashboardGoals, getDayAtmosphere } from "../src/lib/dashboard.js";

const date = new Date(2026, 10, 4, 15);
const goal = (id, due_date, overrides = {}) => ({
  id,
  title: id,
  due_date,
  timeframe: "daily",
  status: "active",
  ...overrides,
});

test("49 unfinished earlier daily goals cannot inflate today’s total or percentage", () => {
  const earlier = Array.from({ length: 49 }, (_, index) => goal(`earlier-${index}`, "2026-05-21"));
  const result = getDashboardGoals(earlier, date);
  assert.equal(result.total, 0);
  assert.equal(result.progress, 0);
  assert.equal(result.today.length, 0);
  assert.equal(result.earlier.length, 49);
  assert.equal(result.active, 49);
});

test("progress includes only goals scheduled today, with earlier and future work kept separate", () => {
  const result = getDashboardGoals(
    [
      goal("today-active", "2026-11-04"),
      goal("today-done", "2026-11-04", { status: "completed", completed_date: "2026-11-04" }),
      goal("earlier", "2026-11-03"),
      goal("earlier-done-now", "2026-11-03", { status: "completed", completed_date: "2026-11-04" }),
      goal("tomorrow", "2026-11-05"),
      goal("undated", null),
    ],
    date,
  );
  assert.equal(result.total, 2);
  assert.equal(result.completed, 1);
  assert.equal(result.remaining, 1);
  assert.equal(result.progress, 50);
  assert.deepEqual(
    result.today.map((item) => item.id),
    ["today-active", "today-done"],
  );
  assert.deepEqual(
    result.earlier.map((item) => item.id),
    ["earlier"],
  );
  assert.deepEqual(
    result.anytime.map((item) => item.id),
    ["undated"],
  );
});

test("weekly goals belong to their current week and never become daily goals", () => {
  const result = getDashboardGoals(
    [
      goal("monday", "2026-11-02", { timeframe: "weekly" }),
      goal("wednesday", "2026-11-04", { timeframe: "weekly" }),
      goal("sunday", "2026-11-01", { timeframe: "weekly", status: "completed" }),
      goal("last-week", "2026-10-25", { timeframe: "weekly" }),
      goal("next-sunday", "2026-11-08", { timeframe: "weekly" }),
      goal("next-week", "2026-11-09", { timeframe: "weekly" }),
    ],
    date,
  );
  assert.equal(result.total, 0);
  assert.equal(result.weekly.length, 3);
  assert.deepEqual(
    result.earlier.map((item) => item.id),
    ["last-week"],
  );
});

test("dated larger goals count on their actual due day; archived goals stay out", () => {
  const result = getDashboardGoals(
    [
      goal("boss", "2026-11-04", { timeframe: "boss_fight" }),
      goal("long", "2026-11-04", { timeframe: "long_term", status: "completed" }),
      goal("archived", "2026-11-04", { status: "archived" }),
    ],
    date,
  );
  assert.equal(result.total, 2);
  assert.equal(result.progress, 50);
});

test("local midnight moves yesterday into Earlier without carrying it into today", () => {
  const goals = [goal("yesterday", "2026-11-04"), goal("today", "2026-11-05")];
  const before = getDashboardGoals(goals, new Date(2026, 10, 4, 23, 59));
  const after = getDashboardGoals(goals, new Date(2026, 10, 5, 0, 0));
  assert.equal(before.today[0].id, "yesterday");
  assert.equal(after.today[0].id, "today");
  assert.equal(after.earlier[0].id, "yesterday");
  assert.equal(after.total, 1);
  assert.deepEqual(
    goals.map((item) => item.id),
    ["yesterday", "today"],
  );
});

test("greeting and landscape follow local morning, afternoon, evening, and night boundaries", () => {
  const at = (hour, minute = 0) => getDayAtmosphere(new Date(2026, 10, 4, hour, minute));
  assert.equal(at(5).greeting, "Good morning");
  assert.equal(at(11, 59).greeting, "Good morning");
  assert.equal(at(12).greeting, "Good afternoon");
  assert.equal(at(17, 59).greeting, "Good afternoon");
  assert.equal(at(18).greeting, "Good evening");
  assert.equal(at(6).period, "morning");
  assert.equal(at(15).period, "afternoon");
  assert.equal(at(18).period, "evening");
  assert.equal(at(20).period, "night");
  assert.equal(at(2).period, "night");
  assert.ok(at(12).skyHeight > at(6).skyHeight);
  assert.ok(at(12).skyHeight > at(19).skyHeight);
});
