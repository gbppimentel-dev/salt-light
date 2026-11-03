import { DAILY_MESSAGES } from "./daily-messages.js";

export const DAILY_VERSES = DAILY_MESSAGES.filter(
  (message) => message.work === "World English Bible",
);
const verseIds = new Set(DAILY_VERSES.map((verse) => verse.id));

// Keep the existing key so a same-day selection survives this upgrade.
export const verseStorageKey = (userId) => `salt-light-verses-v1:${userId}`;

export function getDailyVerse(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY_VERSES[((day % DAILY_VERSES.length) + DAILY_VERSES.length) % DAILY_VERSES.length];
}

export function restoreVerseState(raw, date = new Date()) {
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  let verseId;
  if (raw?.version === 2) verseId = raw.verseId;
  if (
    raw?.version === 1 &&
    Array.isArray(raw.history) &&
    Number.isInteger(raw.index) &&
    raw.index >= 0 &&
    raw.index < raw.history.length
  )
    verseId = raw.history[raw.index];
  return {
    version: 2,
    day,
    verseId: raw?.day === day && verseIds.has(verseId) ? verseId : getDailyVerse(date).id,
  };
}

export function shuffleVerse(state, date = new Date(), random = Math.random()) {
  const current = restoreVerseState(state, date);
  const options = DAILY_VERSES.filter((verse) => verse.id !== current.verseId);
  const index = Math.floor(
    Math.max(0, Math.min(0.999999, Number.isFinite(random) ? random : 0)) * options.length,
  );
  return { ...current, verseId: options[index].id };
}
