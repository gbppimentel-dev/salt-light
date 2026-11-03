import { parseRewardMetadata, rewardTerms } from "./goal-rewards.js";

export const ACTIVITY_LABELS = {
  devotion_completed: "Devotion saved",
  xp_gained: "XP earned",
  faith_gained: "Faith earned",
  xp_spent: "XP spent",
  faith_spent: "Faith spent",
  item_purchased: "Equipment purchased",
  achievement_unlocked: "Milestone unlocked",
  job_changed: "Job changed",
};

function logTime(log) {
  const values = [log.created_date, log.created_at].filter(Boolean);
  const precise = values.find((value) => value instanceof Date || /\d{2}:\d{2}/.test(value));
  const value = precise || values[0];
  const time = value ? new Date(value).getTime() : 0;
  return { time: Number.isFinite(time) ? time : 0, precise: Boolean(precise) };
}

export function groupActivity(logs) {
  const events = [];
  const sorted = logs.map((log) => ({ log, ...logTime(log) })).sort((a, b) => b.time - a.time);
  for (const { log, time, precise } of sorted) {
    const metadata = parseRewardMetadata(log.modifiers);
    const reward = ["devotion_completed", "xp_gained", "faith_gained"].includes(log.action_type);
    let related;
    if (metadata?.eventId) {
      related = events.find((event) => event.eventId === metadata.eventId);
    } else if (reward && time && precise) {
      for (let index = events.length - 1; index >= 0; index--) {
        const event = events[index];
        if (event.time - time > 10_000) break;
        if (
          event.source === log.source &&
          !event.eventId &&
          event.time &&
          event.precise &&
          event.records.every(
            (record) =>
              ["devotion_completed", "xp_gained", "faith_gained"].includes(record.action_type) &&
              record.action_type !== log.action_type,
          )
        ) {
          related = event;
          break;
        }
      }
    }
    if (related) related.records.push(log);
    else
      events.push({
        id: log.id || `activity-${events.length}`,
        source: log.source || ACTIVITY_LABELS[log.action_type] || "Activity",
        time,
        precise,
        eventId: metadata?.eventId,
        metadata,
        records: [log],
      });
  }
  return events;
}

export function activityRewards(event) {
  const metadata =
    event.metadata ||
    event.records.map((record) => parseRewardMetadata(record.modifiers)).find(Boolean);
  if (metadata?.retained)
    return [
      { label: metadata.kind === "goal-reopened" ? "Reopened" : "Already Earned", type: "status" },
    ];
  if (metadata?.kind === "goal-reopened" && !metadata.retained)
    return [
      { label: "Rewards reversed", type: "spent" },
      ...["xp", "faith", "sp"]
        .filter((key) => metadata.reward?.[key]?.total)
        .map((key) => ({
          label: `−${metadata.reward[key].total} ${key === "faith" ? "Faith" : key.toUpperCase()}`,
          type: "spent",
        })),
    ];
  if (metadata?.reward)
    return [
      { label: `+${metadata.reward.xp.total} XP`, type: "XP" },
      ...(metadata.reward.faith.total
        ? [{ label: `+${metadata.reward.faith.total} Faith`, type: "Faith" }]
        : []),
    ];
  return event.records.flatMap((record) => {
    if (record.action_type === "achievement_unlocked")
      return [{ label: "Unlocked", type: "milestone" }];
    const amount = Number(record.amount);
    if (!Number.isFinite(amount) || amount === 0 || record.action_type === "job_changed") return [];
    const type =
      record.icon === "🎉" && record.source?.startsWith("Level Up!")
        ? "SP"
        : record.action_type?.includes("faith")
          ? "Faith"
          : "XP";
    return [
      { label: `${amount > 0 ? "+" : ""}${amount} ${type}`, type: amount < 0 ? "spent" : type },
    ];
  });
}
export function activityEquations(event) {
  const metadata =
    event.metadata ||
    event.records.map((record) => parseRewardMetadata(record.modifiers)).find(Boolean);
  if (metadata?.retained || metadata?.kind === "goal-reopened") return [];
  if (metadata?.reward)
    return [
      { unit: "XP", reward: metadata.reward.xp },
      ...(metadata.reward.faith.total ? [{ unit: "Faith", reward: metadata.reward.faith }] : []),
      ...(metadata.reward.sp?.total ? [{ unit: "SP", reward: metadata.reward.sp }] : []),
    ];
  return event.records.flatMap((record) => {
    if (
      !["xp_gained", "devotion_completed", "faith_gained"].includes(record.action_type) ||
      Number(record.amount) <= 0 ||
      record.source?.startsWith("Level Up!")
    )
      return [];
    const unit = record.action_type.includes("faith") ? "Faith" : "XP";
    const matches =
      String(record.modifiers || "").match(/\+[\d.]+%?\s*(?:XP|Faith)\s*\([^)]+\)/gi) || [];
    const terms = rewardTerms(matches, unit);
    const total = Number(record.amount);
    const base = Number(record.base_amount ?? total);
    const recorded = record.base_amount == null || !terms.length;
    return [
      {
        unit,
        reward: { base, total, terms: record.base_amount == null ? [] : terms, recorded },
        recorded,
        note:
          record.modifiers && (record.base_amount == null || !terms.length)
            ? String(record.modifiers)
            : null,
      },
    ];
  });
}
