import { previewSkillPoints } from "./progression.js";
import { differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import {
  calculateFaithWithPassives,
  calculateXPWithPassives,
  getCharacterEffects,
} from "./game-data.js";
import { rewardTerms, parseRewardMetadata } from "./goal-rewards.js";

export function devotionStreak(entries = [], character = null, date = new Date()) {
  const today = format(date, "yyyy-MM-dd");
  const effects = getCharacterEffects(
    character?.equipped_items || [],
    character?.current_job,
    character?.unlocked_skills || [],
  );
  const protection = effects
    .filter((effect) => effect.kind === "protection")
    .map((effect) => effect.source);
  const unique = new Map();
  for (const entry of entries)
    if (/^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.date <= today) {
      const old = unique.get(entry.date);
      if (!old || Number(entry.streak_day || 0) > Number(old.streak_day || 0))
        unique.set(entry.date, entry);
    }
  const ordered = [...unique.values()].sort((a, b) => a.date.localeCompare(b.date));
  let chain = 0,
    longest = 0,
    previous = null;
  for (const entry of ordered) {
    const gap = previous
      ? differenceInCalendarDays(parseISO(entry.date), parseISO(previous.date))
      : 0;
    chain = gap === 1 || (gap === 2 && protection.length) ? chain + 1 : 1;
    chain = Math.max(chain, Number(entry.streak_day || 0));
    longest = Math.max(longest, chain);
    previous = entry;
  }
  const gap = previous ? differenceInCalendarDays(date, parseISO(previous.date)) : Infinity;
  const protectedGap = gap === 2 && protection.length > 0;
  const current = gap <= 1 || protectedGap ? chain : 0;
  return {
    current,
    longest,
    protection,
    protectedGap,
    entries: ordered.length,
    latest: previous,
    broken: Boolean(previous && !current),
  };
}

export function previewDevotionReward(entries, character, date = new Date()) {
  const today = format(date, "yyyy-MM-dd");
  const streak = devotionStreak(entries, character, date);
  const saved = entries.find((entry) => entry.date === today);
  const day = saved ? saved.streak_day || streak.current : streak.current + 1;
  const baseXP = 20 + Math.max(0, day - 1) * 5;
  const baseFaith = 10 + Math.max(0, day - 1) * 2;
  const args = [
    character?.equipped_items || [],
    character?.current_job,
    character?.unlocked_skills || [],
  ];
  const meta = { streakDay: day, streakBroken: streak.broken };
  const xp = calculateXPWithPassives(baseXP, "devotion", ...args, meta);
  const faith = calculateFaithWithPassives(baseFaith, ...args, meta);
  const week = format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weeklyFirst = !entries.some((entry) => entry.date >= week && entry.date < today);
  const sp = previewSkillPoints(character || {}, { xp: xp.finalXP, weeklyFirst });
  return {
    day,
    streak,
    weeklyFirst,
    sp: { base: sp.base, total: sp.total, terms: rewardTerms(sp.modifiers, "SP") },
    xp: { base: baseXP, total: xp.finalXP, terms: rewardTerms(xp.modifiers) },
    faith: {
      base: baseFaith,
      total: faith.finalFaith,
      terms: rewardTerms(faith.modifiers, "Faith"),
    },
  };
}

export function savedDevotionReward(entry, logs = []) {
  if (!entry) return null;
  return (
    logs.map((log) => parseRewardMetadata(log.modifiers)).find((meta) => meta?.entryId === entry.id)
      ?.reward || null
  );
}

export function makeDevotionActivity(entry, reward, ledger = {}) {
  return {
    title: `Devotion: ${entry.bible_verse}`,
    source: `Devotion: ${entry.bible_verse}`,
    activity_type: "devotion_completed",
    action_type: "devotion_completed",
    amount: reward.xp.total,
    base_amount: reward.xp.base,
    icon: "book-open",
    modifiers: JSON.stringify({
      version: 1,
      kind: "devotion-completed",
      eventId: crypto.randomUUID(),
      entryId: entry.id,
      date: entry.date,
      reward,
      ...ledger,
    }),
  };
}
