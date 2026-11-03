import db from "@/api/db";
import { makeDevotionActivity, previewDevotionReward } from "@/lib/devotion";
import { completeGoalRewards, rewardDebt } from "@/lib/goal-rewards";
import { serializeProgress } from "@/lib/progression";
import { celebrate } from "@/lib/celebrations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function useDevotions() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["devotions"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Devotion.filter({ user_id: user.id });
    },
  });
  const refresh = () =>
    Promise.all(
      ["devotions", "character", "activity_logs"].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
  const save = useMutation({
    mutationFn: ({ verse, notes, entry }) =>
      serializeProgress(async () => {
        if (!verse.trim() || !notes.trim())
          throw new Error("Choose a passage and add your reflection.");
        if (entry)
          return db.entities.Devotion.update(entry.id, {
            bible_verse: verse.trim(),
            notes: notes.trim(),
          });
        const user = await db.auth.me();
        const [entries, characters, logs] = await Promise.all([
          db.entities.Devotion.filter({ user_id: user.id }),
          db.entities.Character.filter({ user_id: user.id }),
          db.entities.ActivityLog.filter({ user_id: user.id }),
        ]);
        const date = format(new Date(), "yyyy-MM-dd");
        if (entries.some((row) => row.date === date))
          throw new Error("Today’s entry is already saved. Refresh to edit it.");
        const current = characters[0];
        if (!current) throw new Error("Create your character to begin.");
        const preview = previewDevotionReward(entries, current);
        const { updated, reward, debt, settled } = completeGoalRewards(
          current,
          preview,
          rewardDebt(logs),
          { goals: 0, weeklyFirst: preview.weeklyFirst },
        );
        const row = await db.entities.Devotion.create({
          date,
          bible_verse: verse.trim(),
          notes: notes.trim(),
          xp_earned: reward.xp.total,
          streak_day: reward.day,
        });
        let characterSaved = false;
        try {
          await db.entities.Character.update(current.id, updated);
          characterSaved = true;
          await db.entities.ActivityLog.create(
            makeDevotionActivity(row, reward, { debt, settled }),
          );
        } catch (error) {
          if (characterSaved)
            await db.entities.Character.update(
              current.id,
              Object.fromEntries(Object.keys(updated).map((key) => [key, current[key] ?? 0])),
            );
          await db.entities.Devotion.delete(row.id);
          throw error;
        }
        return { ...row, reward: { ...reward, settled } };
      }),
    onSuccess: (saved) => {
      if (saved.reward)
        celebrate({ kind: "devotion", title: saved.bible_verse, reward: saved.reward });
      return refresh();
    },
    onError: refresh,
  });
  return { ...query, entries: query.data || [], save, refresh };
}
