import test from "node:test";
import assert from "node:assert/strict";
import { activityEquations, activityRewards, groupActivity } from "../src/lib/activity.js";

const log = (id, action_type, amount, seconds = 0, source = "Devotion: Micah 6:8") => ({
  id,
  action_type,
  amount,
  source,
  created_at: new Date(Date.UTC(2026, 10, 2, 7, 0, seconds)).toISOString(),
});

test("paired XP and Faith rewards share one event while preserving every record and modifier", () => {
  const xp = {
    ...log("xp", "devotion_completed", 29),
    base_amount: 20,
    modifiers: "+9 XP from skills",
  };
  const faith = {
    ...log("faith", "faith_gained", 15, 1),
    base_amount: 10,
    modifiers: "+5 Faith from prayer",
  };
  const events = groupActivity([xp, faith]);
  assert.equal(events.length, 1);
  assert.equal(events[0].records.length, 2);
  assert.ok(events[0].records.includes(xp));
  assert.ok(events[0].records.includes(faith));
  assert.deepEqual(
    activityRewards(events[0])
      .map((item) => item.label)
      .sort(),
    ["+15 Faith", "+29 XP"],
  );
});

test("different sources, distant timestamps, and repeated reward types stay separate", () => {
  const logs = [
    log("one", "xp_gained", 15),
    log("two", "xp_gained", 15, 1),
    log("other", "faith_gained", 10, 2, "Goal: A walk"),
    log("later", "faith_gained", 10, 40),
  ];
  const events = groupActivity(logs);
  assert.equal(events.length, 4);
  assert.deepEqual(
    logs.map((entry) => entry.id),
    ["one", "two", "other", "later"],
  );
});

test("timestamps are sorted newest first and missing dates never merge unrelated records", () => {
  const events = groupActivity([
    { id: "unknown-a", action_type: "xp_gained", source: "Goal", amount: 10 },
    log("newest", "xp_gained", 15, 40),
    { id: "unknown-b", action_type: "faith_gained", source: "Goal", amount: 10 },
  ]);
  assert.equal(events[0].id, "newest");
  assert.equal(events.length, 3);
});

test("zero job changes do not show fake rewards; costs and skill points keep their units", () => {
  assert.deepEqual(activityRewards({ records: [log("job", "job_changed", 0)] }), []);
  assert.deepEqual(activityRewards({ records: [log("cost", "faith_spent", -20)] }), [
    { label: "-20 Faith", type: "spent" },
  ]);
  assert.deepEqual(
    activityRewards({
      records: [{ ...log("level", "xp_gained", 1, 0, "Level Up! Level 12"), icon: "🎉" }],
    }),
    [{ label: "+1 SP", type: "SP" }],
  );
});

test("date-only records are not assumed to describe the same event", () => {
  const events = groupActivity([
    { id: "a", source: "Goal", action_type: "xp_gained", amount: 15, created_date: "2026-11-02" },
    {
      id: "b",
      source: "Goal",
      action_type: "faith_gained",
      amount: 10,
      created_date: "2026-11-02",
    },
  ]);
  assert.equal(events.length, 2);
});

test("legacy rewards without a saved base never display invented arithmetic", () => {
  const event = groupActivity([
    { ...log("old", "xp_gained", 21), modifiers: "+1 XP (Inner Focus), +5 XP (Resolve)" },
  ])[0];
  const equation = activityEquations(event)[0];
  assert.equal(equation.recorded, true);
  assert.equal(equation.reward.total, 21);
  assert.deepEqual(equation.reward.terms, []);
  assert.equal(equation.note, "+1 XP (Inner Focus), +5 XP (Resolve)");
});
