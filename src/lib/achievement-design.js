import { STORY_ACHIEVEMENTS } from "./achievement-stories.js";
import { EQUIPMENT, JOB_TREE, SKILLS } from "./game-data.js";

export const ACHIEVEMENT_RANKS = [
  { tier: 1, name: "Common", numeral: "I" },
  { tier: 2, name: "Uncommon", numeral: "II" },
  { tier: 3, name: "Rare", numeral: "III" },
  { tier: 4, name: "Radiant", numeral: "IV" },
  { tier: 5, name: "Crowned", numeral: "V" },
  { tier: 6, name: "Wonder", numeral: "VI" },
];

export const ACHIEVEMENT_SERIES = [
  {
    id: "level",
    label: "Level milestones",
    types: ["level"],
    thresholds: [2, 5, 10, 15, 20, 30, 40, 50, 60, 75, 90, 100, 125, 150, 200],
    tiers: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6, 6],
    emblem:
      "one simple rising four-point star above three broad ascending steps, a consistent symbol of growth in level",
  },
  {
    id: "goals",
    label: "Goals completed",
    types: ["goals"],
    thresholds: [1, 5, 10, 25, 50, 100, 200, 365, 500, 1000, 2500, 5000, 10000],
    tiers: [1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 6, 6],
    emblem: "one large simple bold checkmark, a consistent symbol of completed goals",
  },
  {
    id: "devotions",
    label: "Devotion milestones",
    types: ["devotions_total"],
    thresholds: [1, 7, 14, 30, 50, 100, 200, 365, 500, 1000, 3650],
    tiers: [1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6],
    emblem:
      "one simple open book of two broad page shapes with a tiny upright cross above its spine, a consistent symbol of devotion",
  },
  {
    id: "streak",
    label: "Devotion streaks",
    types: ["current_streak"],
    thresholds: [3, 7, 30, 40, 100, 180, 365],
    tiers: [1, 2, 4, 5, 6, 6, 6],
    emblem:
      "one bold simple flame made of two broad filled shapes, a consistent symbol of an unbroken devotion streak",
  },
  {
    id: "faith",
    label: "Faith earned",
    types: ["total_faith"],
    thresholds: [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000],
    tiers: [1, 1, 2, 3, 4, 4, 5, 6, 6, 6],
    emblem:
      "one simple two-leaf sprout above a small root fork, a consistent symbol of faith taking root",
  },
  {
    id: "collection",
    label: "Equipment collection",
    types: ["items_owned", "all_items_owned"],
    thresholds: [1, 5, 10, 20, 30, 40, EQUIPMENT.length],
    tiers: [1, 2, 3, 4, 4, 5, 6],
    emblem:
      "one simple closed treasure chest glyph with a broad lid and one large diamond clasp, a consistent symbol of the equipment collection",
  },
  {
    id: "loadout",
    label: "Equipment equipped",
    types: ["items_equipped"],
    thresholds: [1, 3, 6],
    tiers: [1, 3, 5],
    emblem:
      "six simple large square tiles in a two-by-three grid, a consistent symbol of six equipment slots",
  },
  {
    id: "skills",
    label: "Skills learned",
    types: ["skills_unlocked", "all_skills_unlocked"],
    thresholds: [1, 3, 5, 10, 20, 30, 40, SKILLS.length],
    tiers: [1, 1, 2, 3, 4, 4, 5, 6],
    emblem:
      "one bold branching skill-tree glyph with a vertical stem and three large diamond nodes, a consistent symbol of skills learned",
  },
  {
    id: "vocation",
    label: "Job milestones",
    types: ["job"],
    thresholds: [1, 5, 10, 20, 25, 35, 50],
    tiers: [1, 2, 3, 4, 4, 5, 6],
    emblem: "a single simple pictogram representing the achieved vocation",
  },
];

ACHIEVEMENT_SERIES.push({
  id: "stories",
  label: "Stories Along the Way",
  types: ["story"],
  thresholds: STORY_ACHIEVEMENTS.map((item) => item.criteria.order),
  tiers: STORY_ACHIEVEMENTS.map((item) => item.tier),
  emblem: "individual Bible-inspired emblem",
});
export function designAchievement(achievement) {
  const series = ACHIEVEMENT_SERIES.find((item) => item.types.includes(achievement.criteria.type));
  if (!series) throw new Error(`Missing achievement series for ${achievement.id}`);
  const job =
    achievement.criteria.type === "job"
      ? JOB_TREE.find((item) => item.id === achievement.criteria.jobId)
      : null;
  const value =
    achievement.criteria.type === "story"
      ? achievement.criteria.order
      : achievement.criteria.type === "all_items_owned"
        ? EQUIPMENT.length
        : achievement.criteria.type === "all_skills_unlocked"
          ? SKILLS.length
          : job
            ? job.requiredLevel
            : achievement.criteria.target;
  const index = series.thresholds.indexOf(value);
  if (index < 0) throw new Error(`Missing achievement threshold for ${achievement.id}`);
  const tier = series.tiers[index];
  return {
    ...achievement,
    icon: achievement.icon || `/rpg/v2/achievements/${achievement.id}.png`,
    tier: achievement.tier || tier,
    rarity: ACHIEVEMENT_RANKS[(achievement.tier || tier) - 1].name,
    seriesId: series.id,
    seriesLabel: series.label,
    seriesStep: index + 1,
    seriesLength: series.thresholds.length,
    milestoneValue: value,
    rankVariant:
      series.id !== "vocation" && series.tiers.indexOf(tier) !== index ? "advanced" : "base",
  };
}

export function formatAchievementTarget(achievement) {
  if (achievement.criteria.type === "story") return achievement.reference;
  const value = achievement.milestoneValue.toLocaleString("en-US");
  if (["level", "vocation"].includes(achievement.seriesId)) return `Lv ${value}`;
  if (achievement.criteria.type.startsWith("all_")) return `All ${value}`;
  const units = {
    goals: "goals",
    devotions: "devotions",
    streak: "days",
    faith: "Faith",
    collection: "items",
    loadout: "equipped",
    skills: "skills",
  };
  return `${value} ${units[achievement.seriesId]}`;
}
