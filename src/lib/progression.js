import { progressionEffects, progressionEffectTerms } from "./effects.js";
import { getCharacterEffects, getLevelFromXP } from "./game-data.js";

export function applyRewards(character, { xp = 0, faith = 0, goals = 0, weeklyFirst = false }) {
  const totalXP = Math.max(0, (character.total_xp || 0) + xp);
  const before = getLevelFromXP(character.total_xp || 0);
  const after = getLevelFromXP(totalXP);
  const effects = getCharacterEffects(
    character.equipped_items || [],
    character.current_job,
    character.unlocked_skills || [],
  );
  const gainedSP =
    Math.max(0, after.level - before.level) +
    progressionEffects(effects, before.level, after.level, {
      goalsBefore: character.goals_completed || 0,
      goalsAfter: (character.goals_completed || 0) + goals,
      weeklyFirst,
    });
  return {
    total_xp: totalXP,
    xp: after.currentXP,
    level: after.level,
    faith: Math.max(0, (character.faith || 0) + faith),
    total_faith: (character.total_faith || 0) + Math.max(0, faith),
    goals_completed: (character.goals_completed || 0) + goals,
    skill_points: (character.skill_points || 0) + gainedSP,
    total_skill_points: (character.total_skill_points || 0) + gainedSP,
  };
}

let queue = Promise.resolve();
export function serializeProgress(operation) {
  const next = queue.then(operation);
  queue = next.catch(() => {});
  return next;
}

export function previewSkillPoints(
  character = {},
  { xp = 0, goals = 0, weeklyFirst = false } = {},
) {
  const before = getLevelFromXP(character.total_xp || 0),
    after = getLevelFromXP((character.total_xp || 0) + xp);
  const effects = getCharacterEffects(
    character.equipped_items || [],
    character.current_job,
    character.unlocked_skills || [],
  );
  const base = Math.max(0, after.level - before.level);
  const terms = progressionEffectTerms(effects, before.level, after.level, {
    goalsBefore: character.goals_completed || 0,
    goalsAfter: (character.goals_completed || 0) + goals,
    weeklyFirst,
  });
  return {
    base,
    total: base + terms.reduce((sum, term) => sum + term.amount, 0),
    modifiers: terms.map((term) => term.text),
  };
}
