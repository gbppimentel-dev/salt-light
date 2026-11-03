import { addDays, format, subDays } from "date-fns";

const STORAGE_KEY = "salt-light-preview-v1";
export const DEMO_USER = {
  id: "preview-user",
  email: "preview@salt-light.local",
  user_metadata: { full_name: "Alex" },
};
export const isDemo = () => localStorage.getItem("salt-light-mode") === "preview";
const date = (offset = 0) => format(addDays(new Date(), offset), "yyyy-MM-dd");

function seed() {
  const owner = {
    user_id: DEMO_USER.id,
    created_by: DEMO_USER.email,
    created_at: new Date().toISOString(),
  };
  return {
    characters: [
      {
        ...owner,
        id: "preview-character",
        name: "Alex",
        total_xp: 380,
        xp: 65,
        level: 4,
        faith: 52,
        total_faith: 72,
        skill_points: 4,
        total_skill_points: 4,
        goals_completed: 12,
        current_job: "seeker",
        unlocked_items: ["wooden_sword", "leather_cap"],
        equipped_items: ["wooden_sword"],
        unlocked_skills: [],
        earned_achievements: [],
        job_history: ["seeker"],
        public_id: "PREVIEW",
      },
    ],
    goals: [
      [
        "Make room for quiet time",
        "Ten unhurried minutes. A passage, a prayer, a fresh start.",
        "daily",
        15,
        0,
      ],
      [
        "Move your body for 20 minutes",
        "A walk outside counts. Care for what you have been given.",
        "daily",
        15,
        0,
      ],
      [
        "Encourage someone today",
        "Send a thoughtful message or check in with a friend.",
        "daily",
        15,
        0,
      ],
      ["Finish a chapter of your book", "A little wisdom to carry into the week.", "weekly", 40, 2],
      [
        "Build a consistent morning rhythm",
        "Small habits, practiced with intention.",
        "long_term",
        100,
        14,
      ],
      [
        "Take the first step on a big calling",
        "Break it down. Begin with the part you can do today.",
        "boss_fight",
        250,
        30,
      ],
    ].map(([title, description, timeframe, xp_reward, offset], i) => ({
      ...owner,
      id: `preview-goal-${i}`,
      title,
      description,
      timeframe,
      xp_reward,
      due_date: date(offset),
      status: "active",
    })),
    devotions: [1, 2, 3, 4].map((n) => ({
      ...owner,
      id: `preview-devotion-${n}`,
      date: format(subDays(new Date(), n), "yyyy-MM-dd"),
      bible_verse: ["Matthew 5:14-16", "Psalm 23:1-3", "James 1:5", "Micah 6:8"][n - 1],
      notes: [
        "Let my everyday actions bring a little light to the people around me. Today I want to listen well and make time for someone who needs encouragement.",
        "Rest is part of the journey. I can trust God to lead me, even when the next step is small.",
        "Ask for wisdom before rushing toward an answer.",
        "Practice kindness in the ordinary moments.",
      ][n - 1],
      xp_earned: 20,
      streak_day: 5 - n,
    })),
    activity_logs: [
      {
        ...owner,
        id: "preview-activity",
        source: "A quiet moment in the Word",
        action_type: "devotion_completed",
        amount: 20,
        icon: "📖",
      },
    ],
    profiles: [],
  };
}
export function readDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.characters) return saved;
  } catch {}
  const data = seed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}
export function demoEntity(table) {
  return {
    async filter(filters = {}) {
      return (readDemo()[table] || []).filter((row) =>
        Object.entries(filters).every(([key, value]) => value == null || row[key] === value),
      );
    },
    async get(id) {
      return (await this.filter({ id }))[0];
    },
    async create(payload) {
      const data = readDemo();
      const row = {
        ...payload,
        id: crypto.randomUUID(),
        user_id: DEMO_USER.id,
        created_by: DEMO_USER.email,
        created_at: new Date().toISOString(),
      };
      data[table].unshift(row);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return row;
    },
    async update(id, payload) {
      const data = readDemo();
      const index = data[table].findIndex((row) => row.id === id);
      if (index < 0) throw new Error("This entry could not be found.");
      data[table][index] = { ...data[table][index], ...payload };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data[table][index];
    },
    async delete(id) {
      const data = readDemo();
      data[table] = data[table].filter((row) => row.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    },
  };
}
