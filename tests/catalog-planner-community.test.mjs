import test from "node:test";
import assert from "node:assert/strict";
import {
  progressionCatalog,
  equipmentCatalog,
  canChangeJob,
  canLearn,
} from "../src/lib/catalog.js";
import { JOB_TREE, EQUIPMENT, SKILLS } from "../src/lib/game-data.js";
import { copyDates, samePlannedGoal } from "../src/lib/planner.js";
import {
  normalizePublicProfile,
  relationshipFor,
  validateFriendTarget,
} from "../src/lib/community.js";

test("early vocations show only available paths and the next tier", () => {
  const result = progressionCatalog({ level: 1, current_job: "seeker" });
  assert.deepEqual(
    result.available.map((job) => job.id),
    ["seeker"],
  );
  assert.equal(result.teaser.length, 3);
  assert.ok(result.jobs.every((job) => job.tier <= 1));
  const knight = progressionCatalog({
    level: 12,
    current_job: "knight",
    job_history: ["seeker", "warrior"],
  });
  assert.ok(knight.jobs.some((job) => job.id === "legend"));
  assert.ok(!knight.jobs.some((job) => job.id === "dark_knight"));
});
test("spoilers reveal the full catalog without granting access to skills or equipment", () => {
  const char = { level: 1, current_job: "seeker", skill_points: 100, unlocked_skills: [] };
  assert.equal(progressionCatalog(char, true).jobs.length, JOB_TREE.length);
  assert.equal(equipmentCatalog(char, true).items.length, EQUIPMENT.length);
  assert.equal(
    canLearn(
      SKILLS.find((skill) => skill.jobId === "divine_sovereign"),
      char,
    ),
    false,
  );
  assert.ok(equipmentCatalog(char).items.every((item) => item.requiredLevel <= 2));
});
test("learned skills remain available from previously visited branches", () => {
  assert.equal(
    canLearn(
      SKILLS.find((skill) => skill.jobId === "warrior"),
      { current_job: "scholar", job_history: ["seeker", "warrior"], skill_points: 100 },
    ),
    true,
  );
});
test("quick copies use local calendar dates and never include the current day", () => {
  assert.deepEqual(copyDates("rest-of-week", new Date(2026, 10, 8, 23)), []);
  assert.deepEqual(copyDates("next-week", new Date(2026, 10, 3)), [
    "2026-11-09",
    "2026-11-10",
    "2026-11-11",
    "2026-11-12",
    "2026-11-13",
  ]);
  assert.deepEqual(copyDates("tomorrow", new Date(2026, 11, 31, 23)), ["2027-01-01"]);
});
test("copy deduplication distinguishes different details and dates", () => {
  const a = { title: "Read", description: "John 1", timeframe: "daily", due_date: "2026-11-03" };
  assert.equal(samePlannedGoal(a, { ...a, status: "completed" }), true);
  assert.equal(samePlannedGoal(a, { ...a, description: "John 2" }), false);
  assert.equal(samePlannedGoal(a, { ...a, due_date: "2026-11-04" }), false);
});
test("friend profile normalization accepts existing RPC shapes and blocks self-invitations", () => {
  assert.equal(
    normalizePublicProfile([{ target_user_id: "friend", name: "A" }]).targetUserId,
    "friend",
  );
  assert.equal(normalizePublicProfile({ user_id: "friend" }).targetUserId, "friend");
  assert.equal(normalizePublicProfile([]), null);
  assert.throws(() => validateFriendTarget("me", { targetUserId: "me" }));
  assert.equal(validateFriendTarget("me", { targetUserId: "friend" }), "friend");
  const relationship = { requester_id: "friend", addressee_id: "me", status: "pending" };
  assert.equal(relationshipFor([relationship], "me", "friend"), relationship);
});

test("job evolution follows the active branch even when old history contains another family", () => {
  const knight = {
    level: 50,
    current_job: "knight",
    job_history: ["seeker", "scholar", "sage", "warrior"],
  };
  const job = (id) => JOB_TREE.find((item) => item.id === id);
  assert.equal(canChangeJob(job("legend"), knight), true);
  assert.equal(canChangeJob(job("berserker"), knight), true);
  assert.equal(canChangeJob(job("oracle"), knight), false);
  assert.equal(canChangeJob(job("scholar"), knight), false);
  assert.equal(canChangeJob(job("blood_lord"), knight), false);
  assert.equal(canChangeJob(job("scholar"), { ...knight, current_job: "seeker" }), false);
  assert.equal(canChangeJob(job("warrior"), { level: 4, current_job: "seeker" }), false);
  assert.equal(canChangeJob(job("scholar"), { level: 5, current_job: "seeker" }), true);
  assert.ok(
    progressionCatalog(knight).jobs.every(
      (item) => !["scholar", "sage", "oracle", "devotee"].includes(item.id),
    ),
  );
});
