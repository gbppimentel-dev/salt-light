import { useEffect, useRef, useState } from "react";
import { Bug, Check, Feather, Lightbulb, MessageSquare, Send, WandSparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { isDemo } from "@/lib/demo";
import { supabase } from "@/lib/supabase";
import { ActionButton, ChapterIntro, StatusNote } from "@/components/ui/Atelier";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
const categories = [
  { id: "bug", name: "Something Broke", icon: Bug },
  { id: "feature", name: "A New Idea", icon: Lightbulb },
  { id: "improvement", name: "A Little Better", icon: WandSparkles },
  { id: "other", name: "Just a Thought", icon: MessageSquare },
];
export function FeedbackForm() {
  const { user } = useAuth();
  const key = `salt-light-feedback-${user?.id}`;
  const draft = useRef(null);
  if (draft.current === null) {
    try {
      draft.current = JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      draft.current = {};
    }
  }
  const [category, setCategory] = useState(draft.current.category || "bug"),
    [subject, setSubject] = useState(draft.current.subject || ""),
    [message, setMessage] = useState(draft.current.message || ""),
    [page, setPage] = useState(draft.current.page || "/"),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false);
  const lock = useRef(false);
  const subjectInput = useRef(null),
    messageInput = useRef(null);
  const [invalid, setInvalid] = useState({});
  useEffect(() => {
    try {
      if (subject || message)
        localStorage.setItem(key, JSON.stringify({ category, subject, message, page }));
      else localStorage.removeItem(key);
    } catch {}
  }, [key, category, subject, message, page]);
  return (
    <section className="feedback-studio" id="feedback">
      <div className="feedback-form-leaf">
        <div className="folio-heading">
          <span className="settings-section-icon">
            <MessageSquare size={22} />
          </span>
          <div>
            <h2>Make It Better</h2>
            <p>An idea, a rough edge, or something you love.</p>
          </div>
        </div>
        {sent && (
          <div className="feedback-delivered" role="status">
            <Check size={24} />
            <div>
              <strong>Your Note Has Found Its Way</strong>
              <p>Thank you for helping Salt & Light grow.</p>
            </div>
          </div>
        )}
        <form
          noValidate
          onSubmit={async (event) => {
            event.preventDefault();
            if (lock.current) return;
            const missing = { subject: !subject.trim(), message: !message.trim() };
            setInvalid(missing);
            if (missing.subject || missing.message) {
              (missing.subject ? subjectInput : messageInput).current?.focus();
              return;
            }
            setError("");
            setSent(false);
            if (isDemo()) {
              setError("Sign in to send your note. Nothing has been sent from this preview.");
              return;
            }
            lock.current = true;
            setPending(true);
            try {
              const result = await supabase.from("feedback_reports").insert({
                user_id: user.id,
                email: user.email,
                category,
                subject: subject.trim(),
                message: message.trim(),
                page_path: page,
                page_url: `${window.location.origin}${page}`,
              });
              if (result.error) throw result.error;
              setSubject("");
              setMessage("");
              setSent(true);
              localStorage.removeItem(key);
            } catch (failure) {
              setError(failure.message || "Your note couldn’t be sent. Your draft is still here.");
            } finally {
              lock.current = false;
              setPending(false);
            }
          }}
        >
          <div
            className="feedback-categories"
            role="radiogroup"
            aria-label="Feedback category"
            onKeyDown={(event) => {
              const offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
              if (!offset) return;
              event.preventDefault();
              const index = categories.findIndex((item) => item.id === category),
                next = (index + offset + categories.length) % categories.length;
              setCategory(categories[next].id);
              event.currentTarget.querySelectorAll("button")[next]?.focus();
            }}
          >
            {categories.map((item) => (
              <button
                type="button"
                key={item.id}
                role="radio"
                tabIndex={category === item.id ? 0 : -1}
                aria-checked={category === item.id}
                data-kind={item.id}
                onClick={() => {
                  setCategory(item.id);
                  setSent(false);
                }}
                disabled={pending}
              >
                <item.icon size={16} />
                <span>{item.name}</span>
                <i className="feedback-choice-check">
                  {category === item.id && <Check size={11} />}
                </i>
              </button>
            ))}
          </div>
          <div className="folio-fields">
            <label className="folio-field">
              A Short Heading
              <input
                ref={subjectInput}
                aria-label="Feedback subject"
                aria-invalid={invalid.subject || undefined}
                aria-describedby={invalid.subject ? "feedback-subject-error" : undefined}
                value={subject}
                maxLength={160}
                onChange={(event) => {
                  setSubject(event.target.value);
                  setInvalid((old) => ({ ...old, subject: false }));
                  setSent(false);
                }}
                placeholder="What’s on your mind?"
                disabled={pending}
                required
              />
              {invalid.subject && (
                <small id="feedback-subject-error" className="field-error" role="alert">
                  Give your feedback a short title.
                </small>
              )}
            </label>
            <label className="folio-field">
              Where Does It Belong?
              <ChoiceSelect
                aria-label="Feedback page"
                value={page}
                onChange={(event) => setPage(event.target.value)}
                disabled={pending}
              >
                {[
                  ["/", "Today"],
                  ["/goals", "My Goals"],
                  ["/devotion", "Devotion"],
                  ["/character", "My Journey"],
                  ["/mail", "Community"],
                  ["/achievements", "Milestones"],
                  ["/archive", "Completed Goals"],
                  ["/settings", "Settings / General"],
                ].map(([path, label]) => (
                  <option key={path} value={path}>
                    {label}
                  </option>
                ))}
              </ChoiceSelect>
            </label>
          </div>
          <label className="folio-field">
            Your Note
            <textarea
              ref={messageInput}
              aria-label="Feedback message"
              aria-invalid={invalid.message || undefined}
              aria-describedby={invalid.message ? "feedback-message-error" : undefined}
              value={message}
              maxLength={5000}
              onChange={(event) => {
                setMessage(event.target.value);
                setInvalid((old) => ({ ...old, message: false }));
                setSent(false);
              }}
              placeholder="What happened, what you hoped for, or what could make this feel a little better…"
              rows={4}
              disabled={pending}
              required
            />
            {invalid.message && (
              <small id="feedback-message-error" className="field-error" role="alert">
                Add a few words so we can understand.
              </small>
            )}
          </label>
          <StatusNote error onDismiss={() => setError("")}>
            {error}
          </StatusNote>
          <div className="feedback-send">
            <span>{message.length.toLocaleString()} / 5,000</span>
            <ActionButton
              type="submit"
              icon={Send}
              pending={pending}
              className="feedback-send-button"
            >
              Send Feedback
            </ActionButton>
          </div>
        </form>
      </div>
    </section>
  );
}
export default function FeedbackPage() {
  return (
    <div className="atelier-page">
      <ChapterIntro eyebrow="A Note for the Makers" title="Your Feedback" icon={Feather}>
        A thoughtful place grows through thoughtful people.
      </ChapterIntro>
      <FeedbackForm />
    </div>
  );
}
