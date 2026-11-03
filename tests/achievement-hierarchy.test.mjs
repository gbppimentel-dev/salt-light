import test from "node:test";
import assert from "node:assert/strict";
import { ACHIEVEMENTS, getAchievementState } from "../src/lib/achievements.js";
import {
  ACHIEVEMENT_RANKS,
  ACHIEVEMENT_SERIES,
  formatAchievementTarget,
} from "../src/lib/achievement-design.js";
import { EQUIPMENT, SKILLS } from "../src/lib/game-data.js";

const find = (id) => ACHIEVEMENTS.find((a) => a.id === id);

test("harder repeated milestones advance from Common to Wonder", () => {
  assert.equal(find("level_2").tier, 1);
  assert.equal(find("level_100").tier, 6);
  assert.equal(find("goals_1").rarity, "Common");
  assert.equal(find("goals_1000").rarity, "Wonder");
  assert.ok(find("streak_100").tier > find("streak_7").tier);
  assert.ok(find("faith_10000").tier > find("faith_100").tier);
  for (const series of ACHIEVEMENT_SERIES.filter((s) => !["vocation", "stories"].includes(s.id))) {
    const entries = ACHIEVEMENTS.filter((a) => a.seriesId === series.id).sort(
      (a, b) => a.seriesStep - b.seriesStep,
    );
    assert.equal(entries.length, series.thresholds.length);
    for (let i = 0; i < entries.length; i++) {
      assert.equal(entries[i].seriesStep, i + 1);
      assert.equal(entries[i].seriesLength, entries.length);
      assert.equal(entries[i].rarity, ACHIEVEMENT_RANKS[entries[i].tier - 1].name);
      if (i) assert.ok(entries[i].tier >= entries[i - 1].tier);
    }
  }
});

test("completion badges finish the collection and skill series", () => {
  assert.equal(find("all_items_owned").seriesId, find("items_owned_40").seriesId);
  assert.equal(find("all_items_owned").milestoneValue, EQUIPMENT.length);
  assert.ok(find("all_items_owned").tier > find("items_owned_40").tier);
  assert.equal(find("all_skills_unlocked").seriesId, find("skills_40").seriesId);
  assert.equal(find("all_skills_unlocked").milestoneValue, SKILLS.length);
  assert.ok(find("all_skills_unlocked").tier > find("skills_40").tier);
});

test("a shared rarity still distinguishes later series milestones", () => {
  assert.equal(find("level_2").rankVariant, "base");
  assert.equal(find("level_5").rankVariant, "advanced");
  assert.equal(find("level_2").seriesId, find("level_5").seriesId);
  assert.equal(formatAchievementTarget(find("level_100")), "Lv 100");
  assert.equal(formatAchievementTarget(find("goals_1000")), "1,000 goals");
  assert.equal(formatAchievementTarget(find("all_items_owned")), `All ${EQUIPMENT.length}`);
});

test("new badge ranks do not unlock harder milestones prematurely", () => {
  const state = getAchievementState({
    level: 5,
    goals_completed: 5,
    earned_achievements: ["level_2", "goals_1"],
  });
  const earned = new Set(state.unlockedIds);
  assert.ok(earned.has("level_2") && earned.has("goals_5"));
  assert.ok(!earned.has("level_100") && !earned.has("goals_1000"));
  assert.deepEqual(find("goals_1000").criteria, { type: "goals", target: 1000 });
  assert.deepEqual(find("streak_100").criteria, { type: "current_streak", target: 100 });
});

test("saved unlocks retain full completion through the badge redesign", () => {
  const state = getAchievementState({
    level: 1,
    earned_achievements: ACHIEVEMENTS.map((a) => a.id),
  });
  assert.equal(state.totalCount, ACHIEVEMENTS.length);
  assert.equal(state.unlockedCount, ACHIEVEMENTS.length);
  assert.equal(state.completionPercent, 100);
  assert.ok(state.evaluated.every((a) => a.unlocked && a.percent === 100));
});
