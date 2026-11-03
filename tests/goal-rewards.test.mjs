import test from "node:test";
import assert from "node:assert/strict";
import {
  completeGoalRewards,
  reverseGoalRewards,
  rewardDebt,
  goalRewardHistory,
  makeGoalActivity,
  parseRewardMetadata,
  previewGoalReward,
} from "../src/lib/goal-rewards.js";
import { activityEquations, activityRewards, groupActivity } from "../src/lib/activity.js";
import {
  EQUIPMENT,
  JOB_TREE,
  SKILLS,
  calculateFaithForGoal,
  calculateXPWithPassives,
} from "../src/lib/game-data.js";

const goal = {
  id: "goal-a",
  title: "Read",
  status: "active",
  timeframe: "daily",
  xp_reward: 15,
  due_date: "2026-11-02",
};
const date = new Date(2026, 10, 2, 12);

test("large archive receipt lookups parse history once instead of once per goal", () => {
  let reads = 0;
  const reward = previewGoalReward(goal, { current_job: "seeker" }, date);
  const logs = Array.from({ length: 2000 }, (_, index) => ({
    get modifiers() {
      reads++;
      return JSON.stringify({
        version: 1,
        kind: "goal-completed",
        goalId: `goal-${index}`,
        reward,
      });
    },
  }));
  for (let index = 0; index < 2000; index++)
    assert.equal(
      goalRewardHistory({ ...goal, id: `goal-${index}` }, logs).reward.xp.total,
      reward.xp.total,
    );
  assert.equal(reads, 2000);
});

test("the displayed reward equals the award engine across jobs, equipment, skills, and goal scopes", () => {
  for (const job of JOB_TREE)
    for (const timeframe of ["daily", "weekly", "long_term", "boss_fight"]) {
      const equipped_items = EQUIPMENT.filter((_, index) => index % 8 === 0)
        .slice(0, 6)
        .map((item) => item.id);
      const unlocked_skills = SKILLS.filter((_, index) => index % 3 === 0).map((item) => item.id);
      const character = { current_job: job.id, equipped_items, unlocked_skills };
      const result = previewGoalReward({ ...goal, timeframe }, character, date);
      const actual = calculateXPWithPassives(
        15,
        timeframe,
        equipped_items,
        job.id,
        unlocked_skills,
        { isOnTime: true },
      );
      const flat = result.xp.terms
        .filter((term) => !term.percent)
        .reduce((sum, term) => sum + term.amount, 0);
      const percent = result.xp.terms
        .filter((term) => term.percent)
        .reduce((sum, term) => sum + term.amount, 0);
      assert.equal(result.xp.total, actual.finalXP);
      assert.equal(Math.round((15 + flat) * (1 + percent / 100)), result.xp.total);
      assert.equal(
        result.faith.total,
        calculateFaithForGoal(equipped_items, job.id, unlocked_skills, timeframe).faithBonus,
      );
      assert.equal(
        result.faith.total,
        result.faith.terms.reduce((sum, term) => sum + term.amount, 0),
      );
    }
});

test("reward receipts identify goals by ID so repeated titles do not share a reward lock", () => {
  const reward = previewGoalReward(goal, { current_job: "seeker" }, date);
  const record = makeGoalActivity(goal, { kind: "goal-completed", reward, eventId: "first" });
  assert.equal(goalRewardHistory(goal, [record]).collected, true);
  assert.equal(goalRewardHistory({ ...goal, id: "goal-b" }, [record]).collected, false);
  assert.deepEqual(goalRewardHistory(goal, [record]).reward, reward);
  assert.equal(parseRewardMetadata(record.modifiers).goalId, goal.id);
});

test("reopening a legacy completion records that its progression was already earned", () => {
  const record = makeGoalActivity(goal, {
    kind: "goal-reopened",
    retained: true,
    eventId: "reopen",
  });
  assert.equal(record.amount, 0);
  assert.equal(goalRewardHistory(goal, [record]).collected, true);
  assert.deepEqual(activityRewards(groupActivity([record])[0]), [
    { label: "Reopened", type: "status" },
  ]);
  assert.deepEqual(activityEquations(groupActivity([record])[0]), []);
});

test("completion and reopen events do not accidentally merge even when they occur in one second", () => {
  const reward = previewGoalReward(goal, { current_job: "seeker" }, date);
  const records = ["complete", "reopen", "recheck"].map((eventId, index) => ({
    ...makeGoalActivity(goal, {
      kind: index === 1 ? "goal-reopened" : "goal-completed",
      reward,
      retained: index > 0,
      eventId,
    }),
    id: eventId,
    created_at: "2026-11-02T04:00:00.000Z",
  }));
  assert.equal(groupActivity(records).length, 3);
  const earned = groupActivity(records).find((event) => event.eventId === "complete");
  assert.equal(activityEquations(earned)[0].reward.total, reward.xp.total);
});

test("legacy history shows saved numbers without confusing current equipment with original bonuses", () => {
  const legacy = [
    {
      id: "old",
      source: "Goal: Read",
      action_type: "xp_gained",
      amount: 21,
      base_amount: 15,
      modifiers: "+1 XP (Inner Focus), +5 XP (Resolve)",
      created_at: new Date(2026, 10, 2, 12).toISOString(),
    },
  ];
  const history = goalRewardHistory(
    { ...goal, status: "completed", completed_date: "2026-11-02" },
    legacy,
  );
  assert.equal(history.reward.xp.total, 21);
  assert.equal(history.reward.xp.terms.length, 2);
  assert.equal(history.collected, false);
  assert.equal(history.reward.faith.unknown, true);
  assert.equal(goalRewardHistory(goal, legacy).collected, false);
});

test("completion and reopening reverse actual XP, Faith, goal count, level SP, and bonus SP", () => {
  const original = {
    total_xp: 90,
    faith: 10,
    total_faith: 20,
    goals_completed: 4,
    skill_points: 3,
    total_skill_points: 5,
    current_job: "legend",
    equipped_items: ["iron_boots"],
    unlocked_skills: ["sk_roots"],
  };
  let character = { ...original };
  for (let i = 0; i < 10; i++) {
    const award = completeGoalRewards(character, previewGoalReward(goal, character, date));
    assert.ok(award.reward.sp.total > 0);
    const reversal = reverseGoalRewards({ ...character, ...award.updated }, award.reward);
    for (const key of [
      "total_xp",
      "faith",
      "total_faith",
      "goals_completed",
      "skill_points",
      "total_skill_points",
    ])
      assert.equal(reversal.updated[key], original[key], key);
    assert.deepEqual(reversal.debt, { xp: 0, faith: 0, sp: 0 });
    character = { ...character, ...reversal.updated };
  }
});
test("already-spent rewards become a shortfall that the next reward settles without negative balances", () => {
  const reward = {
    xp: { base: 15, total: 15, terms: [] },
    faith: { base: 0, total: 5, terms: [] },
    sp: { base: 1, total: 1, terms: [] },
  };
  const spent = {
    total_xp: 4,
    faith: 2,
    total_faith: 5,
    skill_points: 0,
    total_skill_points: 1,
    goals_completed: 1,
  };
  const reversal = reverseGoalRewards(spent, reward);
  assert.deepEqual(reversal.debt, { xp: 11, faith: 3, sp: 1 });
  assert.equal(reversal.updated.total_xp, 0);
  assert.equal(reversal.updated.faith, 0);
  assert.equal(reversal.updated.skill_points, 0);
  const next = completeGoalRewards({ ...spent, ...reversal.updated }, reward, reversal.debt);
  assert.equal(next.updated.total_xp, 4);
  assert.equal(next.updated.faith, 2);
  assert.equal(next.updated.skill_points, 0);
  assert.deepEqual(next.debt, { xp: 0, faith: 0, sp: 1 });
  const second = reverseGoalRewards({ ...spent, ...next.updated }, next.reward, next.debt);
  assert.deepEqual(second.debt, { xp: 11, faith: 3, sp: 1 });
});
test("the debt ledger follows the newest saved receipt across different goals and devotion rewards", () => {
  const older = {
    ...makeGoalActivity(goal, { kind: "goal-reopened", debt: { xp: 12, faith: 3, sp: 0 } }),
    created_at: "2026-11-03T01:00:00Z",
  };
  const newer = {
    modifiers: JSON.stringify({
      version: 1,
      kind: "devotion-completed",
      debt: { xp: 0, faith: 0, sp: 0 },
    }),
    created_at: "2026-11-03T02:00:00Z",
  };
  assert.deepEqual(rewardDebt([older, newer]), { xp: 0, faith: 0, sp: 0 });
  const devotion = completeGoalRewards(
    { total_xp: 0, goals_completed: 3 },
    { xp: { base: 20, total: 20, terms: [] }, faith: { base: 10, total: 10, terms: [] } },
    rewardDebt([older]),
    { goals: 0 },
  );
  assert.equal(devotion.updated.total_xp, 8);
  assert.equal(devotion.updated.faith, 7);
  assert.equal(devotion.updated.goals_completed, 3);
});
test("reversed receipts unlock recompletion and activity shows deductions rather than gained XP", () => {
  const reward = previewGoalReward(goal, { current_job: "seeker" }, date);
  const completed = {
    ...makeGoalActivity(goal, { kind: "goal-completed", reward }),
    created_at: "2026-11-03T01:00:00Z",
  };
  const reopened = {
    ...makeGoalActivity(goal, { kind: "goal-reopened", reward }),
    created_at: "2026-11-03T02:00:00Z",
  };
  assert.equal(goalRewardHistory(goal, [completed, reopened]).collected, false);
  assert.equal(reopened.amount, -reward.xp.total);
  const event = groupActivity([reopened])[0];
  assert.deepEqual(activityEquations(event), []);
  assert.ok(activityRewards(event).some((item) => item.label === `−${reward.xp.total} XP`));
});
