import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  LockKeyhole,
  UnlockKeyhole,
  PenLine,
  RefreshCw,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "react-router-dom";
import db from "@/api/db";
import { BIBLE_BOOKS } from "@/lib/bible-data";
import { cleanPassage, parsePassage, passageId } from "@/lib/bible-reader";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import { initialDevotionReading } from "@/lib/devotion-schedule";
import { moveViewport } from "@/lib/viewport";
import "@/styles/devotion-reader.css";

export default function DevotionForm({
  onSubmit,
  onCancel,
  isSubmitting,
  isEditing,
  initialVerse = "",
  initialNotes = "",
  draftKey,
  scheduled,
  coverView,
  readOnly = false,
}) {
  const draft = useRef(null);
  if (draft.current === null) {
    try {
      const raw = draftKey ? localStorage.getItem(draftKey) : null;
      let value;
      try {
        value = JSON.parse(raw);
      } catch {
        value = { notes: raw };
      }
      draft.current = value && typeof value === "object" ? value : {};
    } catch {
      draft.current = {};
    }
  }
  const initialReading = initialDevotionReading({
    scheduled,
    initialVerse,
    draft: draft.current,
    editing: isEditing,
  });
  const initial = initialReading.passage;
  const [customPassage, setCustomPassage] = useState(initialReading.custom);
  const [book, setBook] = useState(initial.book),
    [chapter, setChapter] = useState(initial.chapter),
    [start, setStart] = useState(initial.start),
    [end, setEnd] = useState(initial.end);
  const [notes, setNotes] = useState(draft.current.notes || initialNotes),
    [choose, setChoose] = useState(false),
    [passage, setPassage] = useState(""),
    [copyright, setCopyright] = useState(""),
    [loading, setLoading] = useState(false),
    [readerError, setReaderError] = useState(""),
    [error, setError] = useState("");
  const [readerAttempt, setReaderAttempt] = useState(0);
  const [readingOptions, setReadingOptions] = useState(false);
  const [bible, setBible] = useState({
    id: import.meta.env.VITE_NLT_BIBLE_ID || "",
    abbreviation: "NLT",
  });
  const lock = useRef(false);
  const notesInput = useRef(null);
  const locked = Boolean(scheduled && !customPassage && !isEditing);
  const reference = `${book} ${chapter}:${start}${end > start ? `-${end}` : ""}`;
  const data = BIBLE_BOOKS.find((item) => item.name === book),
    verses = data.chapters[chapter - 1];
  const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;
  useEffect(() => {
    let active = true;
    db.auth
      .me()
      .then((user) => {
        if (active && user.user_metadata?.bible_version?.id)
          setBible(user.user_metadata.bible_version);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!draftKey || isEditing) return;
    try {
      if (notes.trim() || customPassage)
        localStorage.setItem(
          draftKey,
          JSON.stringify({ version: 3, notes, verse: reference, customPassage }),
        );
      else localStorage.removeItem(draftKey);
    } catch {}
  }, [draftKey, isEditing, notes, reference, customPassage]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setReaderError("");
    setPassage("");
    setCopyright("");
    const key = import.meta.env.VITE_API_BIBLE_KEY;
    if (!key || !bible.id) {
      setReaderError(
        "Passage preview is unavailable. You can still read in your Bible and reflect here.",
      );
      setLoading(false);
      return () => controller.abort();
    }
    let timeout;
    const timer = setTimeout(async () => {
      setLoading(true);
      timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const url = new URL(
          `https://rest.api.bible/v1/bibles/${bible.id}/passages/${passageId(reference)}`,
        );
        url.searchParams.set("content-type", "html");
        url.searchParams.set("include-notes", "false");
        url.searchParams.set("include-verse-numbers", "true");
        const response = await fetch(url, {
          headers: { "api-key": key },
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error("The passage couldn’t load. Try again by choosing the passage.");
        const body = await response.json(),
          entry = body.data;
        if (active) {
          setPassage(cleanPassage(entry?.content || entry?.text || ""));
          setCopyright(body.data?.copyright || entry?.copyright || "");
          if (!entry)
            setReaderError("No passage returned. Check the reference or read in your Bible.");
        }
      } catch (failure) {
        if (active)
          setReaderError(
            failure.name === "AbortError"
              ? "The reading is taking too long. Try again, or read in your Bible while your draft stays here."
              : failure.message,
          );
      } finally {
        clearTimeout(timeout);
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [reference, bible.id, readerAttempt]);
  return (
    <form
      noValidate
      className="reflection-composer"
      data-cover-view={coverView || undefined}
      data-cover-options={readingOptions || undefined}
      aria-label={
        readOnly
          ? "Saved Scripture passage"
          : isEditing
            ? "Edit reflection"
            : "Write your reflection"
      }
      onSubmit={async (event) => {
        event.preventDefault();
        if (readOnly || lock.current || isSubmitting || !notes.trim() || !parsePassage(reference))
          return;
        lock.current = true;
        setError("");
        try {
          await onSubmit({ verse: reference, notes: notes.trim() });
        } catch (failure) {
          setError(
            failure.message || "Your reflection couldn’t be saved. Your draft is still here.",
          );
        } finally {
          lock.current = false;
        }
      }}
    >
      <div className="reading-leaf">
        {coverView && (
          <div className="cover-reading-title">
            <h2>
              {book}{" "}
              <em>
                {chapter}:{start}
                {end > start ? `–${end}` : ""}
              </em>
            </h2>
            <button
              type="button"
              aria-label="Reading options"
              aria-expanded={readingOptions}
              onClick={() => setReadingOptions(!readingOptions)}
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
        )}
        <div className="reading-leaf-heading">
          <BookOpen size={19} />
          <span>{locked ? "Church Reading" : "Your Reading"}</span>
          <Link to="/settings#bible">{bible.abbreviation}</Link>
        </div>
        {scheduled && !isEditing && (
          <div className="church-reading-plan">
            <span>
              {locked ? <LockKeyhole size={13} /> : <UnlockKeyhole size={13} />}
              {locked ? scheduled.title : "Your Own Passage"}
            </span>
            <a href={scheduled.poster} target="_blank" rel="noreferrer">
              {scheduled.monthLabel} Plan <ArrowUpRight size={12} />
            </a>
          </div>
        )}
        <div className="reading-reference-row">
          <h2>
            {book}{" "}
            <em>
              {chapter}:{start}
              {end > start ? `–${end}` : ""}
            </em>
          </h2>
          {!readOnly && (
            <button
              type="button"
              className="reading-change"
              aria-expanded={choose}
              onClick={() => {
                if (locked) setCustomPassage(true);
                setChoose(!choose);
              }}
              disabled={isSubmitting}
            >
              {locked ? <UnlockKeyhole size={13} /> : <ChevronDown size={13} />}
              {locked ? "Choose My Own" : "Choose a Passage"}
            </button>
          )}
        </div>
        {scheduled && customPassage && !isEditing && (
          <button
            className="reading-relock"
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              setBook(scheduled.book);
              setChapter(scheduled.chapter);
              setStart(scheduled.start);
              setEnd(scheduled.end);
              setCustomPassage(false);
              setChoose(false);
            }}
          >
            <LockKeyhole size={12} />
            Use Church Reading
          </button>
        )}
        {choose && !locked && (
          <div className="passage-picker">
            <label className="folio-field">
              Book
              <ChoiceSelect
                aria-label="Bible book"
                value={book}
                onChange={(event) => {
                  setBook(event.target.value);
                  setChapter(1);
                  setStart(1);
                  setEnd(1);
                }}
              >
                {BIBLE_BOOKS.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </ChoiceSelect>
            </label>
            <label className="folio-field">
              Chapter
              <ChoiceSelect
                aria-label="Bible chapter"
                value={chapter}
                onChange={(event) => {
                  setChapter(Number(event.target.value));
                  setStart(1);
                  setEnd(1);
                }}
              >
                {data.chapters.map((_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </ChoiceSelect>
            </label>
            <div className="folio-fields">
              <label className="folio-field">
                From Verse
                <ChoiceSelect
                  aria-label="First verse"
                  value={start}
                  onChange={(event) => {
                    setStart(Number(event.target.value));
                    setEnd(Number(event.target.value));
                  }}
                >
                  {Array.from({ length: verses }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </ChoiceSelect>
              </label>
              <label className="folio-field">
                Through
                <ChoiceSelect
                  aria-label="Last verse"
                  value={end}
                  onChange={(event) => setEnd(Number(event.target.value))}
                >
                  {Array.from({ length: verses - start + 1 }, (_, i) => (
                    <option key={i} value={start + i}>
                      {start + i}
                    </option>
                  ))}
                </ChoiceSelect>
              </label>
            </div>
          </div>
        )}
        <div className="reading-passage" aria-live="polite">
          {loading ? (
            <div className="passage-skeleton" aria-label="Loading passage">
              <i />
              <i />
              <i />
            </div>
          ) : readerError ? (
            <div className="reading-unavailable">
              <p>{readerError}</p>
              {import.meta.env.VITE_API_BIBLE_KEY && bible.id && (
                <ActionButton
                  type="button"
                  icon={RefreshCw}
                  onClick={() => setReaderAttempt((value) => value + 1)}
                >
                  Try Reading Again
                </ActionButton>
              )}
            </div>
          ) : (
            <div dangerouslySetInnerHTML={{ __html: passage }} />
          )}
        </div>
        {copyright && <p className="passage-copyright">{copyright.replace(/<[^>]*>/g, "")}</p>}
      </div>
      <div className="writing-leaf" hidden={readOnly}>
        <div className="writing-leaf-heading">
          <PenLine size={17} />
          <h3>{isEditing ? "Return to Your Words" : "Make Room to Reflect"}</h3>
          <span>{words} words</span>
        </div>
        <details className="reflection-prompt-disclosure" open={!coverView || undefined}>
          <summary>
            Reflection Prompts <ChevronDown size={15} />
          </summary>
          <div className="reflection-prompts">
            {["What stood out?", "How will I live this?", "A prayer to carry."].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setNotes((value) => `${value}${value ? "\n\n" : ""}${prompt}\n`);
                  requestAnimationFrame(() => {
                    const field = notesInput.current;
                    if (!field) return;
                    field.focus({ preventScroll: true });
                    field.setSelectionRange(field.value.length, field.value.length);
                    field.scrollTop = field.scrollHeight;
                    moveViewport(field, { nearest: true });
                  });
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        </details>
        <label className="sr-only" htmlFor="reflection-notes">
          Your reflection
        </label>
        <textarea
          ref={notesInput}
          id="reflection-notes"
          aria-label="Your reflection"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Let your thoughts find their way onto the page…"
          disabled={isSubmitting}
          required
        />
        <StatusNote error>{error}</StatusNote>
        <div className="reflection-composer-footer">
          <span>{isEditing ? "Rewards already collected" : "Your next small win"}</span>
          {onCancel && (
            <ActionButton className="quiet" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </ActionButton>
          )}
          <ActionButton type="submit" icon={Check} pending={isSubmitting} disabled={!notes.trim()}>
            {isEditing ? "Save Reflection" : "Complete Devotion"}
          </ActionButton>
        </div>
      </div>
    </form>
  );
}
