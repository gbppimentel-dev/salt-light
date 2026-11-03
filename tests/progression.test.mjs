import test from "node:test";
import assert from "node:assert/strict";
import { applyRewards, serializeProgress } from "../src/lib/progression.js";
import { getLevelFromXP } from "../src/lib/game-data.js";

const character = {
  total_xp: 90,
  faith: 5,
  total_faith: 10,
  skill_points: 1,
  total_skill_points: 1,
  goals_completed: 3,
  equipped_items: [],
};

test("goal completion levels up and earns a skill point", () => {
  const next = applyRewards(character, { xp: 15, goals: 1 });
  assert.equal(next.level, 2);
  assert.equal(next.xp, 5);
  assert.equal(next.skill_points, 2);
  assert.equal(next.total_skill_points, 2);
  assert.equal(next.goals_completed, 4);
});

test("devotion rewards level up without incrementing goal count", () => {
  const next = applyRewards(character, { xp: 20, faith: 12 });
  assert.equal(next.level, 2);
  assert.equal(next.xp, 10);
  assert.equal(next.skill_points, 2);
  assert.equal(next.goals_completed, 3);
  assert.equal(next.faith, 17);
  assert.equal(next.total_faith, 22);
});

test("multiple level-ups award each earned skill point", () => {
  const next = applyRewards(character, { xp: 500 });
  const info = getLevelFromXP(590);
  assert.equal(next.level, info.level);
  assert.equal(next.xp, info.currentXP);
  assert.equal(next.skill_points, 1 + info.level - 1);
});

test("equipment adds its level-up skill point bonus", () => {
  const next = applyRewards({ ...character, equipped_items: ["iron_boots"] }, { xp: 15 });
  assert.equal(next.skill_points, 3);
});

test("progress queue continues after a failed operation", async () => {
  const order = [];
  const first = serializeProgress(async () => {
    order.push(1);
    throw new Error("offline");
  });
  const second = serializeProgress(async () => {
    order.push(2);
    return 7;
  });
  await assert.rejects(first, /offline/);
  assert.equal(await second, 7);
  assert.deepEqual(order, [1, 2]);
});
