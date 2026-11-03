import { shuffleVerse, DAILY_VERSES, restoreVerseState, verseStorageKey } from "@/lib/daily-verses";
import { useEffect, useState } from "react";
import { format } from "date-fns";

function readSelection(key, date) {
  try {
    return restoreVerseState(JSON.parse(localStorage.getItem(key)), date);
  } catch {
    return restoreVerseState(null, date);
  }
}

export default function useVerseSelection(userId, date) {
  const key = verseStorageKey(userId);
  const day = format(date, "yyyy-MM-dd");
  const [record, setRecord] = useState(() => ({ key, state: readSelection(key, date) }));
  const [storageError, setStorageError] = useState(false);
  const state =
    record.key === key ? restoreVerseState(record.state, date) : readSelection(key, date);

  useEffect(() => {
    setRecord({ key, state: readSelection(key, new Date(`${day}T12:00:00`)) });
    function sync(event) {
      if (event.key === key || event.key === null)
        setRecord({ key, state: readSelection(key, new Date()) });
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, day]);

  useEffect(() => {
    if (record.key !== key || record.state.day !== day) return;
    try {
      localStorage.setItem(key, JSON.stringify(record.state));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [record, key, day]);

  function shuffle() {
    const random = Math.random();
    setRecord((current) => ({
      key,
      state: shuffleVerse(
        current.key === key ? current.state : readSelection(key, date),
        date,
        random,
      ),
    }));
  }

  return {
    shuffle,
    storageError,
    verse: DAILY_VERSES.find((verse) => verse.id === state.verseId),
  };
}
