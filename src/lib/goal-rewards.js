import { applyRewards, previewSkillPoints } from "./progression.js";
import {
  calculateFaithForGoal,
  calculateXPWithPassives,
  EQUIPMENT,
  JOB_TREE,
  SKILLS,
} from "./game-data.js";

export function parseRewardMetadata(value) {
  if (typeof value !== "string" || !value.startsWith("{")) return null;
  try {
    const data = JSON.parse(value);
    return data.version === 1 &&
      (data.kind?.startsWith("goal-") || data.kind === "devotion-completed")
      ? data
      : null;
  } catch {
    return null;
  }
}

export function rewardTerms(modifiers = [], unit = "XP") {
  return modifiers.map((text) => {
    const match = text.match(/^\+([\d.]+)(%)?\s*(?:XP|Faith|SP)\s*\((.+)\)$/i);
    const source = match?.[3] || text;
    const kind = SKILLS.some((item) => item.name === source)
      ? "Skill"
      : EQUIPMENT.some((item) => item.name === source)
        ? "Equipment"
        : JOB_TREE.some((item) => item.name === source)
          ? "Job"
          : "Bonus";
    return {
      source,
      kind,
      amount: Number(match?.[1] || 0),
      percent: Boolean(match?.[2]),
      unit,
      text,
    };
  });
}

export function previewGoalReward(goal, character, date = new Date()) {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const base = goal.xp_reward || 15;
  const xp = calculateXPWithPassives(
    base,
    goal.timeframe,
    character?.equipped_items || [],
    character?.current_job,
    character?.unlocked_skills || [],
    { isOnTime: !goal.due_date || goal.due_date >= day },
  );
  const faith = calculateFaithForGoal(
    character?.equipped_items || [],
    character?.current_job,
    character?.unlocked_skills || [],
    goal.timeframe,
  );
  const sp = previewSkillPoints(character || {}, { xp: xp.finalXP, goals: 1 });
  return {
    sp: { base: sp.base, total: sp.total, terms: rewardTerms(sp.modifiers, "SP") },
    xp: { base, total: xp.finalXP, terms: rewardTerms(xp.modifiers) },
    faith: { base: 0, total: faith.faithBonus, terms: rewardTerms(faith.modifiers, "Faith") },
  };
}

const historyIndexes = new WeakMap();
function historyIndex(logs) {
  const cached = historyIndexes.get(logs);
  if (cached?.length === logs.length) return cached;
  const byGoal = new Map(),
    legacyBySource = new Map();
  for (const log of logs) {
    const meta = parseRewardMetadata(log.modifiers);
    if (meta?.goalId) {
      if (!byGoal.has(meta.goalId)) byGoal.set(meta.goalId, []);
      byGoal.get(meta.goalId).push({ log, meta });
    } else if (!meta) {
      if (!legacyBySource.has(log.source)) legacyBySource.set(log.source, []);
      legacyBySource.get(log.source).push(log);
    }
  }
  for (const related of byGoal.values())
    related.sort(
      (a, b) =>
        new Date(b.log.created_at || b.log.created_date || 0).getTime() -
        new Date(a.log.created_at || a.log.created_date || 0).getTime(),
    );
  const index = { length: logs.length, byGoal, legacyBySource };
  historyIndexes.set(logs, index);
  return index;
}

export function goalRewardHistory(goal, logs = []) {
  const index = historyIndex(logs);
  const related = index.byGoal.get(goal.id) || [];
  let receipt = related.find((entry) => entry.meta.reward)?.meta.reward;
  if (!receipt && goal.status === "completed") {
    const legacy = index.legacyBySource.get(`Goal: ${goal.title}`) || [];
    const candidates = legacy
      .filter(
        (log) =>
          log.source === `Goal: ${goal.title}` &&
          log.action_type === "xp_gained" &&
          Number(log.amount) > 0,
      )
      .filter((log) => {
        if (!goal.completed_date) return true;
        const date = new Date(log.created_at || log.created_date || 0);
        return (
          [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
          ].join("-") === goal.completed_date
        );
      });
    if (candidates.length === 1) {
      const xp = candidates[0];
      const faith = legacy.find(
        (log) =>
          log.source === xp.source &&
          log.action_type === "faith_gained" &&
          Math.abs(
            new Date(log.created_at || log.created_date).getTime() -
              new Date(xp.created_at || xp.created_date).getTime(),
          ) <= 10000,
      );
      const terms = (log) =>
        rewardTerms(
          String(log?.modifiers || "").match(/\+[\d.]+%?\s*(?:XP|Faith|SP)\s*\([^)]+\)/gi) || [],
          log?.action_type === "faith_gained" ? "Faith" : "XP",
        );
      receipt = {
        xp: {
          base: Number(xp.base_amount ?? xp.amount),
          total: Number(xp.amount),
          terms: xp.base_amount == null ? [] : terms(xp),
          recorded: xp.base_amount == null,
        },
        faith: {
          base: Number(faith?.base_amount ?? faith?.amount ?? 0),
          total: Number(faith?.amount || 0),
          terms: faith?.base_amount == null ? [] : terms(faith),
          unknown: !faith,
          recorded: faith?.base_amount == null || !faith?.modifiers,
        },
      };
    }
  }
  return {
    collected: related[0]?.meta.kind === "goal-completed" || Boolean(related[0]?.meta.retained),
    debt: related[0]?.meta.debt || {},
    reward: receipt || null,
  };
}

export function makeGoalActivity(
  goal,
  { kind, reward = null, retained = false, debt = {}, settled = {}, eventId },
) {
  const meta = { version: 1, kind, goalId: goal.id, eventId, reward, retained, debt, settled };
  const sign = kind === "goal-reopened" && !retained ? -1 : 1;
  return {
    title: `Goal: ${goal.title}`,
    source: `Goal: ${goal.title}`,
    activity_type: "xp_gained",
    action_type: "xp_gained",
    amount: retained ? 0 : sign * (reward?.xp.total || 0),
    base_amount: retained ? 0 : sign * (reward?.xp.base || 0),
    modifiers: JSON.stringify(meta),
    icon: "target",
  };
}

// Receipts carry any already-spent shortfall, so reopening cannot mint currency.
export function completeGoalRewards(
  character,
  reward,
  debt = {},
  { goals = 1, weeklyFirst = false } = {},
) {
  const xp = Math.max(0, reward.xp.total - (debt.xp || 0));
  const faith = Math.max(0, reward.faith.total - (debt.faith || 0));
  const updated = applyRewards(character, { xp, faith, goals, weeklyFirst });
  const sp = updated.skill_points - (character.skill_points || 0);
  const spReceipt = previewSkillPoints(character, { xp, goals, weeklyFirst });
  updated.skill_points = (character.skill_points || 0) + Math.max(0, sp - (debt.sp || 0));
  updated.total_faith = (character.total_faith || 0) + reward.faith.total;
  updated.total_skill_points = (character.total_skill_points || 0) + sp;
  return {
    updated,
    reward: {
      ...reward,
      sp: { base: spReceipt.base, total: sp, terms: rewardTerms(spReceipt.modifiers, "SP") },
    },
    debt: {
      xp: Math.max(0, (debt.xp || 0) - reward.xp.total),
      faith: Math.max(0, (debt.faith || 0) - reward.faith.total),
      sp: Math.max(0, (debt.sp || 0) - sp),
    },
    settled: {
      xp: reward.xp.total - xp,
      faith: reward.faith.total - faith,
      sp: Math.min(sp, debt.sp || 0),
    },
  };
}

export function reverseGoalRewards(character, reward, outstanding = {}) {
  const amount = {
    xp: reward?.xp.total || 0,
    faith: reward?.faith.total || 0,
    sp: reward?.sp?.total || 0,
  };
  const updated = applyRewards(character, { xp: -amount.xp, faith: -amount.faith });
  updated.goals_completed = Math.max(0, (character.goals_completed || 0) - 1);
  updated.total_faith = Math.max(0, (character.total_faith || 0) - amount.faith);
  updated.skill_points = Math.max(0, (character.skill_points || 0) - amount.sp);
  updated.total_skill_points = Math.max(0, (character.total_skill_points || 0) - amount.sp);
  return {
    updated,
    debt: {
      xp: (outstanding.xp || 0) + Math.max(0, amount.xp - (character.total_xp || 0)),
      faith: (outstanding.faith || 0) + Math.max(0, amount.faith - (character.faith || 0)),
      sp: (outstanding.sp || 0) + Math.max(0, amount.sp - (character.skill_points || 0)),
    },
  };
}

export function rewardDebt(logs = []) {
  const entries = logs
    .map((log) => ({ log, meta: parseRewardMetadata(log.modifiers) }))
    .filter((entry) => entry.meta?.debt)
    .sort(
      (a, b) =>
        new Date(b.log.created_at || b.log.created_date || 0) -
        new Date(a.log.created_at || a.log.created_date || 0),
    );
  return entries[0]?.meta.debt || {};
}
