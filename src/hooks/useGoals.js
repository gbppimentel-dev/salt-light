import { samePlannedGoal } from "@/lib/planner";
import { serializeProgress } from "@/lib/progression";
import {
  rewardDebt,
  completeGoalRewards,
  reverseGoalRewards,
  goalRewardHistory,
  makeGoalActivity,
  previewGoalReward,
} from "@/lib/goal-rewards";
import { celebrate } from "@/lib/celebrations";
import db from "@/api/db";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";

export function useGoals({ notify = true } = {}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Goal.filter({ user_id: user.id });
    },
  });
  const refresh = () =>
    Promise.all(
      ["goals", "character", "activity_logs"].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
  const complete = useMutation({
    mutationFn: (goal) =>
      serializeProgress(async () => {
        const current = await db.entities.Goal.get(goal.id);
        if (current.status !== "active") throw new Error("This goal is already complete.");
        const user = await db.auth.me();
        const [character] = await db.entities.Character.filter({ user_id: user.id });
        if (!character) throw new Error("Create your character before completing goals.");
        const today = format(new Date(), "yyyy-MM-dd");
        const logs = await db.entities.ActivityLog.filter({ user_id: user.id });
        const history = goalRewardHistory(current, logs);
        const retained = history.collected;
        const settlement = retained
          ? null
          : completeGoalRewards(character, previewGoalReward(current, character), rewardDebt(logs));
        const reward = retained ? history.reward : settlement.reward;
        const updated = settlement?.updated;
        await db.entities.Goal.complete(current.id, today);
        let characterSaved = false;
        try {
          if (updated) {
            await db.entities.Character.update(character.id, updated);
            characterSaved = true;
          }
          await db.entities.ActivityLog.create(
            makeGoalActivity(current, {
              kind: "goal-completed",
              reward,
              retained,
              debt: settlement?.debt || rewardDebt(logs),
              settled: settlement?.settled,
              eventId: crypto.randomUUID(),
            }),
          );
        } catch (error) {
          if (characterSaved)
            await db.entities.Character.update(
              character.id,
              Object.fromEntries(Object.keys(updated).map((key) => [key, character[key] ?? 0])),
            );
          await db.entities.Goal.update(current.id, { status: "active", completed_date: null });
          throw error;
        }
        return { goal: current, reward, retained, settled: settlement?.settled, kind: "completed" };
      }),
    onSuccess: (result) => {
      celebrate({ ...result, title: result.goal.title });
      return refresh();
    },
    onError: (error) => {
      refresh();
      if (notify) toast.error(error.message || "Could not complete this goal.");
    },
  });
  const reopen = useMutation({
    mutationFn: (goal) =>
      serializeProgress(async () => {
        const current = await db.entities.Goal.get(goal.id);
        if (current.status !== "completed") throw new Error("This goal is already open.");
        const user = await db.auth.me();
        const logs = await db.entities.ActivityLog.filter({ user_id: user.id });
        const history = goalRewardHistory(current, logs);
        const reward = history.reward;
        const [character] = await db.entities.Character.filter({ user_id: user.id });
        if (!character) throw new Error("Your character could not be loaded.");
        const { updated, debt } = reverseGoalRewards(character, reward, rewardDebt(logs));
        await db.entities.Goal.reopen(current.id);
        let characterSaved = false;
        try {
          await db.entities.Character.update(character.id, updated);
          characterSaved = true;
          await db.entities.ActivityLog.create(
            makeGoalActivity(current, {
              kind: "goal-reopened",
              reward,
              debt,
              eventId: crypto.randomUUID(),
            }),
          );
        } catch (error) {
          if (characterSaved)
            await db.entities.Character.update(
              character.id,
              Object.fromEntries(Object.keys(updated).map((key) => [key, character[key] ?? 0])),
            );
          await db.entities.Goal.update(current.id, {
            status: "completed",
            completed_date: current.completed_date || null,
          });
          throw error;
        }
        return {
          goal: current,
          reward,
          debt,
          kind: "reopened",
          retained: false,
          unknownReward: !reward,
        };
      }),
    onSuccess: (result) => {
      celebrate({ ...result, title: result.goal.title });
      return refresh();
    },
    onError: (error) => {
      refresh();
      if (notify) toast.error(error.message || "Could not reopen this goal.");
    },
  });
  const create = useMutation({
    mutationFn: (data) => db.entities.Goal.create(data),
    onSuccess: () => {
      refresh();
      if (notify) toast.success("Your next step is on the page.");
    },
    onError: (error) => {
      if (notify) toast.error(error.message);
    },
  });
  const edit = useMutation({
    mutationFn: ({ id, data }) => db.entities.Goal.update(id, data),
    onSuccess: () => {
      if (notify) toast.success("Goal updated.");
      return refresh();
    },
    onError: (error) => {
      if (notify) toast.error(error.message);
    },
  });
  const remove = useMutation({
    mutationFn: (goal) => db.entities.Goal.delete(goal.id),
    onSuccess: refresh,
    onError: (error) => {
      if (notify) toast.error(error.message);
    },
  });
  const copy = useMutation({
    mutationFn: async ({ goal, target }) => {
      const dates = [...new Set(Array.isArray(target) ? target : [target])].filter(Boolean);
      const user = await db.auth.me();
      const existing = await db.entities.Goal.filter({ user_id: user.id });
      let count = 0;
      for (const date of dates) {
        const payload = {
          title: goal.title,
          description: goal.description,
          timeframe: goal.timeframe,
          xp_reward: goal.xp_reward,
          due_date: date,
          status: "active",
        };
        if (existing.some((item) => samePlannedGoal(item, payload))) continue;
        const row = await db.entities.Goal.create(payload);
        existing.push(row);
        count++;
      }
      return count;
    },
    onSuccess: (count) => {
      refresh();
      if (notify) toast.success(`Copied to ${count} day${count === 1 ? "" : "s"}.`);
    },
    onError: (error) => {
      refresh();
      if (notify) toast.error(error.message);
    },
  });
  return {
    ...query,
    goals: query.data || [],
    complete,
    reopen,
    create,
    edit,
    remove,
    copy,
    refresh,
  };
}
