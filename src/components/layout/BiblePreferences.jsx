import { useEffect, useState } from "react";
import { BookOpen, LoaderCircle, RotateCw } from "lucide-react";
import db from "@/api/db";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { isDemo } from "@/lib/demo";

const choices = [
  {
    key: "nlt",
    name: "New Living Translation",
    abbreviation: "NLT",
    matches: ["new living translation", "nlt"],
  },
  {
    key: "niv",
    name: "New International Version",
    abbreviation: "NIV",
    matches: ["new international version", "niv"],
  },
  { key: "message", name: "The Message", abbreviation: "MSG", matches: ["the message", "msg"] },
  {
    key: "kjv",
    name: "King James Version",
    abbreviation: "KJV",
    matches: ["king james version", "kjv"],
  },
];
export default function BiblePreferences() {
  const [available, setAvailable] = useState([]),
    [current, setCurrent] = useState({
      key: "nlt",
      name: "New Living Translation",
      abbreviation: "NLT",
    }),
    [loading, setLoading] = useState(true),
    [pending, setPending] = useState(null),
    [note, setNote] = useState(""),
    [attempt, setAttempt] = useState(0),
    [libraryError, setLibraryError] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    setLoading(true);
    setLibraryError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let active = true;
    (async () => {
      try {
        const user = await db.auth.me();
        const saved = user.user_metadata?.bible_version;
        if (saved && active) setCurrent(saved);
        const key = import.meta.env.VITE_API_BIBLE_KEY;
        if (!key) {
          if (active) {
            setAvailable(choices);
            setLibraryError(
              "The passage reader isn’t connected yet. You can still write and save devotions.",
            );
          }
          return;
        }
        const response = await fetch("https://rest.api.bible/v1/bibles", {
          headers: { "api-key": key },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Available translations couldn’t refresh.");
        const body = await response.json();
        if (active)
          setAvailable(
            choices.map((choice) => {
              const found = body.data?.find(
                (item) =>
                  (!item.language?.id || item.language.id === "eng") &&
                  choice.matches.some((match) =>
                    [item.name, item.nameLocal, item.abbreviation, item.abbreviationLocal]
                      .filter(Boolean)
                      .join(" ")
                      .toLowerCase()
                      .includes(match),
                  ),
              );
              return {
                ...choice,
                id: found?.id || (choice.key === "nlt" ? import.meta.env.VITE_NLT_BIBLE_ID : ""),
              };
            }),
          );
      } catch (failure) {
        if (active) {
          setAvailable(
            choices.map((choice) => ({
              ...choice,
              id:
                choice.key === "nlt" && import.meta.env.VITE_API_BIBLE_KEY
                  ? import.meta.env.VITE_NLT_BIBLE_ID
                  : "",
            })),
          );
          setLibraryError(
            failure.name === "AbortError"
              ? "The Bible library took too long to respond. Your saved edition is unchanged."
              : failure.message,
          );
        }
      } finally {
        clearTimeout(timeout);
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);
  async function choose(choice) {
    if (pending || !choice.id) return;
    setPending(choice.key);
    setError("");
    try {
      if (isDemo())
        throw new Error("Sign in to save a reading preference. Your current edition is unchanged.");
      const user = await db.auth.me();
      const version = {
        key: choice.key,
        id: choice.id,
        name: choice.name,
        abbreviation: choice.abbreviation,
        language: "English",
      };
      const result = await db.auth.updateUser({
        data: { ...(user.user_metadata || {}), bible_version: version },
      });
      if (result.error) throw result.error;
      setCurrent(version);
      setNote(`${choice.abbreviation} is ready for your next devotion.`);
    } catch (failure) {
      setError(failure.message || "Your preference couldn’t save.");
    } finally {
      setPending(null);
    }
  }
  return (
    <section className="settings-bible" id="bible" aria-labelledby="bible-preference-heading">
      <div className="settings-section-icon">
        <BookOpen size={22} />
      </div>
      <div className="settings-reading-copy">
        <h2 id="bible-preference-heading">Bible Translation</h2>
        <p>Your reading companion in Devotions.</p>
      </div>
      <div className="settings-reading-control">
        <ChoiceSelect
          aria-label="Bible translation"
          value={current.key}
          onChange={(event) => {
            const choice = available.find((item) => item.key === event.target.value);
            if (choice) choose(choice);
          }}
          disabled={loading || Boolean(pending) || !available.some((choice) => choice.id)}
          options={(available.length ? available : choices).map((choice) => ({
            value: choice.key,
            label: `${choice.abbreviation} · ${choice.name}`,
            description: !choice.id
              ? "Unavailable in the connected library"
              : current.key === choice.key
                ? "Your Current Translation"
                : undefined,
            disabled: !choice.id,
          }))}
        />
        {(pending || loading) && (
          <LoaderCircle
            size={14}
            className="animate-spin"
            aria-label={pending ? "Saving translation" : "Loading translations"}
          />
        )}
      </div>
      {libraryError && (
        <StatusNote error>
          <div className="settings-library-error">
            <span>{libraryError}</span>
            {import.meta.env.VITE_API_BIBLE_KEY && (
              <ActionButton
                className="quiet"
                icon={RotateCw}
                onClick={() => setAttempt((old) => old + 1)}
              >
                Try Again
              </ActionButton>
            )}
          </div>
        </StatusNote>
      )}
      <StatusNote error onDismiss={() => setError("")}>
        {error}
      </StatusNote>
      <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
    </section>
  );
}
