import useVerseSelection from "@/hooks/useVerseSelection";
import useFittedText from "@/hooks/useFittedText";
import { getDailyQuoteParts } from "@/lib/daily-messages";
import { useAuth } from "@/lib/AuthContext";
import { Shuffle } from "lucide-react";
import "@/styles/verse-card.css";

export default function VerseCard({ date }) {
  const { user } = useAuth();
  const { verse, shuffle, storageError } = useVerseSelection(user?.id || "signed-out", date);
  const { prefix, ending } = getDailyQuoteParts(verse.text);
  const quote = useFittedText(verse.text);
  return (
    <section className="daily-verse-card" aria-label="Verse of the day">
      <div className="daily-verse-heading">
        <p className="eyebrow">Verse of the Day</p>
        <div className="daily-verse-reference">
          <cite>
            <a href={verse.source} target="_blank" rel="noopener noreferrer">
              {verse.attribution.replace(/\s*·\s*WEB$/, "")}
            </a>
          </cite>
          <button
            type="button"
            className="verse-shuffle"
            onClick={shuffle}
            aria-label="Choose another verse"
          >
            <Shuffle size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="daily-verse-copy">
        <blockquote aria-live="polite" aria-atomic="true">
          <p key={verse.id} ref={quote}>
            <span className="verse-text-body">
              {prefix}
              <span className="landing-quote-ending">{ending}</span>
            </span>
          </p>
        </blockquote>
      </div>
      {storageError && (
        <p className="verse-storage-note" role="status">
          Storage unavailable. Saved for this session.
        </p>
      )}
    </section>
  );
}
