import test from "node:test";
import assert from "node:assert/strict";
import {
  EQUIPMENT,
  JOB_TREE,
  SKILLS,
  calculateXPWithPassives,
  calculateFaithWithPassives,
  calculateFaithForGoal,
  getSkillCost,
} from "../src/lib/game-data.js";
import { parsePassive } from "../src/lib/effects.js";
import { applyRewards, previewSkillPoints } from "../src/lib/progression.js";
import { previewGoalReward } from "../src/lib/goal-rewards.js";

test("every advertised job, skill, and equipment effect has a recognized behavior", () => {
  for (const job of JOB_TREE)
    for (const bonus of job.bonuses)
      assert.ok(parsePassive(bonus, job.name).length, `${job.name}: ${bonus}`);
  for (const item of [...EQUIPMENT, ...SKILLS]) {
    const text = item.passive ?? item.description;
    if (!item.passive && !SKILLS.includes(item)) continue;
    assert.ok(parsePassive(text, item.name).length, `${item.name}: ${text}`);
  }
});
test("elite and mixed-scope bonuses apply once and only to their matching goals", () => {
  assert.equal(calculateXPWithPassives(100, "long_term", ["novice_tome"]).finalXP, 105);
  assert.equal(calculateXPWithPassives(15, "daily", ["novice_tome"]).finalXP, 15);
  assert.equal(calculateXPWithPassives(40, "weekly", [], "paladin").finalXP, 50);
  assert.equal(calculateXPWithPassives(250, "boss_fight", [], "paladin").finalXP, 260);
  assert.equal(calculateXPWithPassives(20, "devotion", [], "paladin").finalXP, 20);
});
test("short descriptions, slash notation, and compound XP/Faith rewards are honored", () => {
  assert.equal(
    calculateFaithWithPassives(10, ["holy_tome", "devotee_rosary"], "priest").finalFaith,
    29,
  );
  assert.equal(calculateFaithForGoal(["seraph_blade"], null, [], "boss_fight").faithBonus, 10);
  assert.equal(calculateFaithForGoal(["seraph_blade"], null, [], "daily").faithBonus, 0);
  assert.equal(calculateXPWithPassives(15, "daily", [], "berserker").finalXP, 20);
});
test("streak-day passives scale with the actual reflection count", () => {
  const faithful = SKILLS.find((item) => item.description === "+3 XP per streak day");
  const actual = calculateXPWithPassives(
    35,
    "devotion",
    [],
    "devotee",
    [faithful.id, "sk_anointed"],
    { streakDay: 4 },
  );
  assert.equal(actual.finalXP, 52);
  assert.ok(
    actual.modifiers.includes("+12 XP (Faithful)") ||
      actual.modifiers.some((term) => term.startsWith("+12 XP")),
  );
});
test("on-time bonuses do not apply to late goals or devotion entries", () => {
  assert.equal(
    calculateXPWithPassives(15, "daily", [], null, ["sk_resolve"], { isOnTime: false }).finalXP,
    15,
  );
  assert.equal(
    calculateXPWithPassives(15, "daily", [], null, ["sk_resolve"], { isOnTime: true }).finalXP,
    20,
  );
  assert.equal(calculateXPWithPassives(20, "devotion", [], null, ["sk_resolve"]).finalXP, 20);
});
test("all-bonus amplification doubles bonuses rather than the base reward", () => {
  const result = calculateXPWithPassives(15, "daily", ["omega_robe", "cloth_cape"], "seeker", [
    "sk_focus",
  ]);
  assert.equal(result.finalXP, 25);
  assert.equal(calculateXPWithPassives(15, "daily", ["omega_robe"]).finalXP, 15);
});
test("skill discounts, periodic SP, and level-up SP use the same effective costs and totals", () => {
  assert.equal(
    getSkillCost(
      SKILLS.find((item) => item.id === "sk_focus"),
      "sage",
    ),
    0,
  );
  const char = {
    total_xp: 90,
    current_job: "legend",
    equipped_items: ["iron_boots"],
    goals_completed: 4,
    skill_points: 0,
    total_skill_points: 0,
  };
  const result = applyRewards(char, { xp: 15, goals: 1 });
  assert.equal(result.skill_points, 5);
  assert.equal(previewSkillPoints(char, { xp: 15, goals: 1 }).total, 5);
  const periodic = {
    total_xp: 0,
    goals_completed: 4,
    equipped_items: ["sage_crystal"],
    skill_points: 0,
  };
  assert.equal(applyRewards(periodic, { goals: 1 }).skill_points, 1);
  assert.equal(applyRewards(periodic, { goals: 0 }).skill_points, 0);
});
test("goal reward previews include skill points that will actually be awarded", () => {
  const char = {
    total_xp: 90,
    current_job: "seeker",
    equipped_items: ["iron_boots"],
    goals_completed: 4,
    skill_points: 0,
  };
  const reward = previewGoalReward({ timeframe: "daily", xp_reward: 15 }, char);
  const updated = applyRewards(char, { xp: reward.xp.total, faith: reward.faith.total, goals: 1 });
  assert.equal(reward.sp.total, updated.skill_points);
});

test("the three starting job specialities separate task, devotion, and balanced rewards", () => {
  assert.equal(calculateXPWithPassives(20, "devotion", [], "scholar").finalXP, 28);
  assert.equal(calculateXPWithPassives(15, "daily", [], "warrior").finalXP, 18);
  assert.equal(calculateXPWithPassives(15, "daily", [], "devotee").finalXP, 17);
  assert.equal(calculateFaithWithPassives(10, [], "devotee").finalFaith, 13);
  assert.equal(calculateXPWithPassives(20, "devotion", [], "warrior").finalXP, 20);
});
