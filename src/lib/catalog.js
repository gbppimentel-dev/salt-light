import { EQUIPMENT, JOB_TREE, SKILLS, getSkillCost } from "./game-data.js";

export function jobAccess(character = {}) {
  const history = new Set([...(character.job_history || []), character.current_job || "seeker"]);
  for (const id of [...history]) {
    let cursor = JOB_TREE.find((job) => job.id === id);
    while (cursor?.requiredJob) {
      history.add(cursor.requiredJob);
      cursor = JOB_TREE.find((job) => job.id === cursor.requiredJob);
    }
  }
  return history;
}
export function jobLineage(id = "seeker") {
  const chain = [];
  let job = JOB_TREE.find((item) => item.id === id);
  while (job) {
    chain.unshift(job);
    job = JOB_TREE.find((item) => item.id === job.requiredJob);
  }
  return chain;
}
export function activeJobBranch(character = {}) {
  const id =
    character.current_job && character.current_job !== "seeker"
      ? character.current_job
      : [...(character.job_history || [])].reverse().find((id) => id !== "seeker");
  return id ? jobLineage(id)[1]?.id : null;
}
export function canChangeJob(job, character = {}) {
  if (!job) return false;
  if (job.id === character.current_job) return true;
  if ((character.level || 1) < job.requiredLevel) return false;
  const branch = activeJobBranch(character);
  if (branch && job.id !== "seeker" && jobLineage(job.id)[1]?.id !== branch) return false;
  const lineage = jobLineage(character.current_job);
  return !job.requiredJob || lineage.some((parent) => parent.id === job.requiredJob);
}
export function progressionCatalog(character = {}, spoilers = false) {
  const history = jobAccess(character);
  const branch = activeJobBranch(character);
  const available = JOB_TREE.filter((job) => canChangeJob(job, character));
  const highestTier = Math.max(...available.map((job) => job.tier));
  const next = JOB_TREE.filter(
    (job) =>
      !available.includes(job) &&
      (!branch || jobLineage(job.id)[1]?.id === branch) &&
      job.tier > highestTier &&
      available.some((parent) => parent.id === job.requiredJob),
  );
  const nextTier = Math.min(...next.map((job) => job.tier));
  const teaser = next.filter((job) => job.tier === nextTier);
  const visible = spoilers ? [...JOB_TREE] : [...available, ...teaser];
  return {
    history,
    available,
    teaser,
    jobs: visible.sort((a, b) => a.tier - b.tier),
    skills: SKILLS.filter(
      (skill) =>
        spoilers ||
        visible.some((job) => job.id === skill.jobId) ||
        (character.unlocked_skills || []).includes(skill.id),
    ),
  };
}
export function equipmentCatalog(character = {}, spoilers = false) {
  const level = character.level || 1,
    job = character.current_job || "seeker";
  const owned = new Set([...(character.unlocked_items || []), ...(character.equipped_items || [])]);
  const jobAllowed = (item) => !item.requiredJob || item.requiredJob.includes(job);
  const available = EQUIPMENT.filter(
    (item) => owned.has(item.id) || (jobAllowed(item) && item.requiredLevel <= level),
  );
  const next = EQUIPMENT.filter(
    (item) => jobAllowed(item) && item.requiredLevel > level && !owned.has(item.id),
  );
  const nextLevel = Math.min(...next.map((item) => item.requiredLevel));
  const teaser = next.filter((item) => item.requiredLevel === nextLevel).slice(0, 3);
  return { available, teaser, items: spoilers ? EQUIPMENT : [...available, ...teaser], nextLevel };
}
export function canLearn(skill, character = {}) {
  return (
    jobAccess(character).has(skill.jobId) &&
    !(character.unlocked_skills || []).includes(skill.id) &&
    (character.skill_points || 0) >= getSkillCost(skill, character.current_job)
  );
}
