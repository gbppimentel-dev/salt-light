import test from "node:test";
import assert from "node:assert/strict";
import { format, subDays } from "date-fns";
import {
  getAchievementState,
  computeCurrentStreak,
  computeMaxStreak,
} from "../src/lib/achievements.js";

const entry = (days) => ({ date: format(subDays(new Date(), days), "yyyy-MM-dd") });

test("earned milestones stay unlocked when a streak expires", () => {
  const state = getAchievementState({ level: 1, earned_achievements: ["streak_3"] });
  const streak = state.evaluated.find((item) => item.id === "streak_3");
  assert.equal(streak.unlocked, true);
  assert.equal(streak.percent, 100);
  assert.equal(streak.current, streak.target);
});

test("duplicate entries do not inflate a streak", () => {
  assert.equal(computeCurrentStreak([entry(0), entry(0), entry(1), entry(2)]), 3);
});

test("yesterday's streak remains available before today's devotion", () => {
  assert.equal(computeCurrentStreak([entry(1), entry(2)]), 2);
});

test("maximum streak handles gaps and date-only values", () => {
  assert.equal(computeMaxStreak([entry(1), entry(2), entry(5), entry(6), entry(7)]), 3);
});
