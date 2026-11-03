import { useEffect, useState } from "react";
import { Check, Sparkles, Undo2, X, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import RpgIcon from "@/components/character/RpgIcon";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { ActionButton } from "./Atelier";
import { subscribeCelebrations } from "@/lib/celebrations";

export function StarBurst({ count = 16 }) {
  return (
    <span className="game-burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{ "--i": i, "--angle": `${(i * 360) / count}deg`, "--delay": `${(i % 4) * 35}ms` }}
        />
      ))}
    </span>
  );
}
export function QuestFeedback({ feedback, onDismiss }) {
  const reopened = feedback.kind === "reopened";
  return (
    <div
      key={feedback.key || `${feedback.kind}:${feedback.title}`}
      className="quest-result"
      data-reopened={reopened}
      role="status"
    >
      <span className="quest-result-medallion">
        <StarBurst count={10} />
        {reopened ? <Undo2 size={24} /> : <Check size={27} />}
      </span>
      <div className="quest-result-copy">
        <small>
          {reopened
            ? "BACK ON THE BOARD"
            : feedback.kind === "devotion"
              ? "DEVOTION COMPLETE!"
              : feedback.kind === "edited"
                ? "QUEST REWRITTEN"
                : feedback.kind === "deleted"
                  ? "BOARD CLEARED"
                  : "QUEST COMPLETE!"}
        </small>
        <strong>{feedback.title}</strong>
        {reopened && (
          <span>
            {feedback.unknownReward
              ? "Original reward receipt unavailable. Only recorded rewards can be reversed."
              : "Rewards reversed. Ready for another try."}
          </span>
        )}
      </div>
      {feedback.reward && !feedback.retained && (
        <div className="quest-result-loot">
          {[
            ["xp", "XP"],
            ["faith", "Faith"],
            ["sp", "SP"],
          ].map(
            ([key, unit]) =>
              Boolean(feedback.reward[key]?.total) && (
                <span key={key} data-unit={key}>
                  <b>
                    {reopened ? "−" : "+"}
                    <AnimatedNumber value={feedback.reward[key].total} />
                  </b>
                  {unit}
                </span>
              ),
          )}
        </div>
      )}
      {Object.values(feedback.settled || {}).some(Boolean) && (
        <small className="quest-result-debt">
          {Object.entries(feedback.settled)
            .filter(([, amount]) => amount)
            .map(([unit, amount]) => `${amount} ${unit.toUpperCase()}`)
            .join(" · ")}{" "}
          offset against previously spent rewards.
        </small>
      )}
      {Object.values(feedback.debt || {}).some(Boolean) && (
        <small className="quest-result-debt">
          Already-spent rewards will be offset from your next rewards.
        </small>
      )}
      {onDismiss && (
        <button type="button" aria-label="Dismiss task update" onClick={onDismiss}>
          <X size={15} />
        </button>
      )}
    </div>
  );
}
function anotherDialogIsOpen() {
  return [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].some(
    (element) =>
      !element.classList.contains("milestone-award-dialog") &&
      element.getAttribute("data-state") !== "closed" &&
      element.getClientRects().length > 0,
  );
}
export default function AdventureCelebrations() {
  const [queue, setQueue] = useState([]);
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const receive = (detail) => {
      const incoming = { ...detail, receivedAt: Date.now() };
      setCovered(anotherDialogIsOpen());
      if (
        incoming.kind === "milestone" &&
        !(incoming.ids || []).some((id) => ACHIEVEMENTS.some((item) => item.id === id))
      )
        return;
      setQueue((old) => {
        if (incoming.kind !== "milestone")
          return [...old.filter((item) => item.kind === "milestone"), incoming].slice(-8);
        const active = old[0]?.kind === "milestone" ? old[0] : null;
        const notices = old.filter((item) => item.kind !== "milestone").slice(-1);
        const waiting = old.filter((item) => item.kind === "milestone" && item !== active);
        if (!incoming.preview) {
          const pending = waiting.find((item) => !item.preview);
          if (pending)
            return [
              active,
              ...waiting.map((item) =>
                item === pending
                  ? { ...item, ids: [...new Set([...item.ids, ...incoming.ids])] }
                  : item,
              ),
              ...notices,
            ].filter(Boolean);
        }
        return [active, ...waiting, incoming, ...notices].filter(Boolean).slice(0, 8);
      });
    };
    return subscribeCelebrations(receive);
  }, []);
  const event = queue[0];
  const dismiss = () =>
    setQueue((old) =>
      old
        .slice(1)
        .filter((item) => item.kind === "milestone" || Date.now() - item.receivedAt < 6500),
    );
  useEffect(() => {
    if (!queue.length) return;
    let frame;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCovered(anotherDialogIsOpen()));
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "aria-hidden"],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [queue.length]);
  useEffect(() => {
    if (!event || event.kind === "milestone") return;
    const timer = setTimeout(
      () => setQueue((old) => (old[0]?.key === event.key ? old.slice(1) : old)),
      6500,
    );
    return () => clearTimeout(timer);
  }, [event]);
  if (!event || covered) return null;
  const medals = (event.ids || [])
    .map((id) => ACHIEVEMENTS.find((item) => item.id === id))
    .filter(Boolean);
  if (event.kind === "milestone" && medals.length)
    return (
      <Dialog open onOpenChange={(open) => !open && dismiss()}>
        <DialogContent className="milestone-award-dialog" key={event.key}>
          <div className="award-stage">
            <div className="award-rays" />
            <StarBurst count={20} />
            <RpgIcon src={medals[0].icon} size={154} eager />
          </div>
          <span className="award-kicker">
            {event.preview ? "CELEBRATION PREVIEW" : "NEW MILESTONE UNLOCKED"}
          </span>
          <DialogTitle>{medals[0].name}</DialogTitle>
          <DialogDescription>{medals[0].description}</DialogDescription>
          <span className="award-reference">{medals[0].reference || medals[0].rarity}</span>
          {medals.length > 1 && (
            <div className="award-more">
              <strong>+{medals.length - 1} more for your collection</strong>
              <div>
                {medals.slice(1, 7).map((item) => (
                  <span key={item.id} title={item.name}>
                    <RpgIcon src={item.icon} size={42} />
                  </span>
                ))}
              </div>
            </div>
          )}
          <ActionButton icon={Sparkles} onClick={dismiss}>
            {event.preview ? "That’s the Feeling!" : "On to the Next Adventure"}
          </ActionButton>
          {event.preview && (
            <small className="award-preview-note">
              Preview only · no progress or rewards changed
            </small>
          )}
        </DialogContent>
      </Dialog>
    );
  return (
    <div className="adventure-notification" key={event.key}>
      {event.kind === "completed" || event.kind === "reopened" || event.kind === "devotion" ? (
        <QuestFeedback feedback={event} onDismiss={dismiss} />
      ) : (
        <div className="game-notice" role="status">
          <span className="game-notice-art">
            {event.art ? <RpgIcon src={event.art} size={46} /> : <ShieldCheck size={30} />}
            <StarBurst count={8} />
          </span>
          <div>
            <small>{event.label || "CHARACTER UPDATED"}</small>
            <strong>{event.title}</strong>
            {event.description && <span>{event.description}</span>}
            {event.retry === "milestones" && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  window.dispatchEvent(new Event("salt-light:retry-milestones"));
                  dismiss();
                }}
              >
                Try Again
              </button>
            )}
          </div>
          <button aria-label="Dismiss update" onClick={dismiss}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
