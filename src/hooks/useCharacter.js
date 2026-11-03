import { communityAPI } from "@/api/community";
import { useAuth } from "@/lib/AuthContext";
import db from "@/api/db";
import { ACHIEVEMENTS, getAchievementState } from "@/lib/achievements";
import { EQUIPMENT, JOB_TREE, SKILLS, getLevelFromXP, getSkillCost } from "@/lib/game-data";
import { canChangeJob } from "@/lib/catalog";
import { celebrate } from "@/lib/celebrations";
import { serializeProgress } from "@/lib/progression";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useReducer, useRef } from "react";

const MAX_EQUIPPED = 6;
const unique = (items) => [...new Set(Array.isArray(items) ? items.filter(Boolean) : [])];

export async function logActivity({ action_type, source, amount, base_amount, modifiers, icon }) {
  try {
    await db.entities.ActivityLog.create({
      title: source,
      activity_type: action_type,
      action_type,
      source,
      amount,
      base_amount: base_amount ?? amount,
      modifiers: modifiers || "",
      icon: icon || "🌱",
    });
  } catch (error) {
    console.warn("Activity could not be recorded", error);
  }
}

export function useCharacter({ syncAchievements = false } = {}) {
  const client = useQueryClient();
  const { user } = useAuth();
  const { data: friendships = [], isSuccess: friendsReady } = useQuery({
    queryKey: ["friendships", user?.id],
    enabled: Boolean(user),
    queryFn: () => communityAPI.list(user.id),
  });
  const query = useQuery({
    queryKey: ["character"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Character.filter({ user_id: user.id });
    },
  });
  const { data: goals = [], isSuccess: goalsReady } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Goal.filter({ user_id: user.id });
    },
  });
  const { data: devotions = [], isSuccess: devotionsReady } = useQuery({
    queryKey: ["devotions"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Devotion.filter({ user_id: user.id });
    },
  });
  const raw = query.data?.[0];
  const levelInfo = getLevelFromXP(raw?.total_xp || 0);
  const character = useMemo(
    () =>
      raw
        ? {
            ...raw,
            level: getLevelFromXP(raw.total_xp || 0).level,
            unlocked_items: unique(raw.unlocked_items),
            equipped_items: unique(raw.equipped_items),
            unlocked_skills: unique(raw.unlocked_skills),
            earned_achievements: unique(raw.earned_achievements),
            job_history: unique(raw.job_history),
            current_job: raw.current_job || "seeker",
            faith: raw.faith || 0,
            skill_points: raw.skill_points || 0,
          }
        : null,
    [raw],
  );
  const achievementState = useMemo(
    () => getAchievementState(character, goals, devotions, friendships),
    [character, goals, devotions, friendships],
  );
  const refresh = () =>
    Promise.all(
      ["character", "activity_logs"].map((key) => client.invalidateQueries({ queryKey: [key] })),
    );

  const syncing = useRef(false);
  const retry = useRef({ attempts: 0, timer: null });
  const [syncRevision, rerunSync] = useReducer((value) => value + 1, 0);
  useEffect(() => {
    if (!syncAchievements) return;
    const tryAgain = () => {
      retry.current.attempts = 0;
      rerunSync();
    };
    const state = retry.current;
    window.addEventListener("salt-light:retry-milestones", tryAgain);
    return () => {
      clearTimeout(state.timer);
      window.removeEventListener("salt-light:retry-milestones", tryAgain);
    };
  }, [syncAchievements]);

  useEffect(() => {
    if (
      !syncAchievements ||
      !goalsReady ||
      !devotionsReady ||
      !friendsReady ||
      !character ||
      !achievementState.newlyUnlocked.length ||
      syncing.current ||
      retry.current.attempts >= 3
    )
      return;
    syncing.current = true;
    let saved = false;
    serializeProgress(async () => {
      const current = await db.entities.Character.get(character.id);
      const earned = unique([
        ...(current.earned_achievements || []),
        ...achievementState.earnedIds,
      ]);
      const newlyEarned = achievementState.newlyUnlocked.filter(
        (id) => !(current.earned_achievements || []).includes(id),
      );
      if (newlyEarned.length) {
        await db.entities.Character.update(character.id, { earned_achievements: earned });
        client.setQueryData(["character"], (rows) =>
          rows?.map((row) =>
            row.id === character.id ? { ...row, earned_achievements: earned } : row,
          ),
        );
        celebrate({ kind: "milestone", ids: newlyEarned });
        const awards = newlyEarned.map((id) => ACHIEVEMENTS.find((item) => item.id === id));
        await logActivity({
          action_type: "achievement_unlocked",
          source:
            awards.length === 1
              ? `Milestone: ${awards[0].name}`
              : `Milestones: ${awards.length} New Discoveries`,
          amount: awards.length,
          modifiers: awards.length > 1 ? awards.map((item) => item.name).join(" · ") : "",
          icon: awards[0].icon,
        });
      }
      saved = true;
      retry.current.attempts = 0;
      await client.invalidateQueries({ queryKey: ["character"] });
      await client.invalidateQueries({ queryKey: ["activity_logs"] });
    })
      .catch(() => {
        retry.current.attempts++;
        if (retry.current.attempts < 3)
          retry.current.timer = setTimeout(rerunSync, retry.current.attempts * 2000);
        else
          celebrate({
            kind: "sync-error",
            title: "Your Medals Need a Moment",
            label: "CONNECTION INTERRUPTED",
            description: "Your progress is safe. Retry to save your new milestones.",
            retry: "milestones",
          });
      })
      .finally(() => {
        syncing.current = false;
        if (saved) rerunSync();
      });
  }, [
    syncAchievements,
    goalsReady,
    devotionsReady,
    friendsReady,
    character,
    achievementState,
    client,
    syncRevision,
  ]);

  const create = useMutation({
    mutationFn: (name) =>
      serializeProgress(async () => {
        const user = await db.auth.me();
        const existing = await db.entities.Character.filter({ user_id: user.id });
        if (existing.length) return existing[0];
        return db.entities.Character.create({
          name: name.trim().slice(0, 40),
          level: 1,
          xp: 0,
          total_xp: 0,
          faith: 0,
          total_faith: 0,
          skill_points: 1,
          total_skill_points: 1,
          current_job: "seeker",
          goals_completed: 0,
          equipped_items: ["wooden_sword"],
          unlocked_items: ["wooden_sword"],
          unlocked_skills: [],
        });
      }),
    onSuccess: (current) => {
      client.setQueryData(["character"], [current]);
      refresh();
    },
  });

  const action = useMutation({
    mutationFn: ({ type, input }) =>
      serializeProgress(async () => {
        const current = await db.entities.Character.get(character.id);
        const level = getLevelFromXP(current.total_xp || 0).level;
        if (type === "equip") {
          const item = EQUIPMENT.find((item) => item.id === input);
          const equipped = unique(current.equipped_items);
          if (!item) throw new Error("Unknown equipment.");
          if (equipped.includes(input))
            return db.entities.Character.update(current.id, {
              equipped_items: equipped.filter((id) => id !== input),
            });
          if (
            level < item.requiredLevel ||
            (item.requiredJob && !item.requiredJob.includes(current.current_job)) ||
            (!(current.unlocked_items || []).includes(input) && (item.xpCost || item.faithCost))
          )
            throw new Error("This item isn’t available to your character yet.");
          if (equipped.length >= MAX_EQUIPPED)
            throw new Error("All six slots are full. Unequip an item first.");
          return db.entities.Character.update(current.id, {
            equipped_items: [...equipped, input],
            unlocked_items: unique([...(current.unlocked_items || []), input]),
          });
        }
        if (type === "buy") {
          const item = EQUIPMENT.find((item) => item.id === input.itemId);
          if (!item || (current.unlocked_items || []).includes(item.id))
            throw new Error("This item is already owned or unavailable.");
          if (
            level < item.requiredLevel ||
            (item.requiredJob && !item.requiredJob.includes(current.current_job))
          )
            throw new Error("Follow the item’s level and job requirements first.");
          if ((current.total_xp || 0) < item.xpCost || (current.faith || 0) < item.faithCost)
            throw new Error("You need a little more XP or Faith for this item.");
          const total = (current.total_xp || 0) - item.xpCost;
          const info = getLevelFromXP(total);
          const result = await db.entities.Character.update(current.id, {
            unlocked_items: unique([...(current.unlocked_items || []), item.id]),
            total_xp: total,
            xp: info.currentXP,
            level: info.level,
            faith: (current.faith || 0) - item.faithCost,
          });
          if (item.xpCost)
            await logActivity({
              action_type: "xp_spent",
              source: `Equipment: ${item.name}`,
              amount: -item.xpCost,
              icon: item.icon,
            });
          if (item.faithCost)
            await logActivity({
              action_type: "faith_spent",
              source: `Equipment: ${item.name}`,
              amount: -item.faithCost,
              icon: item.icon,
            });
          return result;
        }
        if (type === "skill") {
          const skill = SKILLS.find((item) => item.id === input.skillId);
          const accessible = new Set(current.job_history || []);
          let job = current.current_job;
          while (job) {
            accessible.add(job);
            job = JOB_TREE.find((item) => item.id === job)?.requiredJob;
          }
          if (
            !skill ||
            !accessible.has(skill.jobId) ||
            (current.unlocked_skills || []).includes(skill.id) ||
            (current.skill_points || 0) < getSkillCost(skill, current.current_job)
          )
            throw new Error("This skill isn’t available yet.");
          return db.entities.Character.update(current.id, {
            unlocked_skills: unique([...(current.unlocked_skills || []), skill.id]),
            skill_points: (current.skill_points || 0) - getSkillCost(skill, current.current_job),
          });
        }
        const job = JOB_TREE.find((item) => item.id === input);
        const history = unique([...(current.job_history || []), current.current_job || "seeker"]);
        if (!canChangeJob(job, { ...current, level }))
          throw new Error("Follow the job path and level requirements first.");
        const result = await db.entities.Character.update(current.id, {
          current_job: job.id,
          equipped_items: (current.equipped_items || []).filter((id) => {
            const item = EQUIPMENT.find((item) => item.id === id);
            return (
              item &&
              level >= item.requiredLevel &&
              (!item.requiredJob || item.requiredJob.includes(job.id))
            );
          }),
          job_history: unique([...history, job.id]),
        });
        await logActivity({
          action_type: "job_changed",
          source: `New path: ${job.name}`,
          amount: 0,
          icon: job.icon,
        });
        return result;
      }),
    onSuccess: refresh,
  });

  return {
    character,
    levelInfo,
    achievementState,
    achievementUnlockedIds: achievementState.unlockedIds,
    achievementCompletionPercent: achievementState.completionPercent,
    achievementUnlockedCount: achievementState.unlockedCount,
    achievementTotalCount: achievementState.totalCount,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    createCharacter: create.mutateAsync,
    toggleEquip: (input) => action.mutateAsync({ type: "equip", input }),
    buyEquipment: (input) => action.mutateAsync({ type: "buy", input }),
    unlockSkill: (input) => action.mutateAsync({ type: "skill", input }),
    changeJob: (input) => action.mutateAsync({ type: "job", input }),
    MAX_EQUIPPED,
  };
}
