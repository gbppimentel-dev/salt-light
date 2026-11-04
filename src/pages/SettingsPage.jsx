import { useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Download, LogOut, ChevronDown, Shield, ShieldCheck } from "lucide-react";
import { moveViewport } from "@/lib/viewport";
import db from "@/api/db";
import { supabase } from "@/lib/supabase";
import { isDemo } from "@/lib/demo";
import { useAuth } from "@/lib/AuthContext";
import { useCharacter } from "@/hooks/useCharacter";
import { getJobById } from "@/lib/game-data";
import RpgIcon from "@/components/character/RpgIcon";
import BiblePreferences from "@/components/layout/BiblePreferences";
import { FeedbackForm } from "./FeedbackPage";
import HoldButton from "@/components/ui/HoldButton";
import { ActionButton, ChapterIntro, StatusNote } from "@/components/ui/Atelier";
import "@/styles/settings.css";

export default function SettingsPage() {
  const { user, signOut, finishAccountDeletion } = useAuth();
  const location = useLocation();
  const { character, levelInfo } = useCharacter();
  const job = getJobById(character?.current_job || "seeker");
  useEffect(() => {
    if (!location.hash) return;
    const timer = setTimeout(
      () =>
        document.getElementById(location.hash.slice(1))?.scrollIntoView({
          block: "nearest",
          behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "instant"
            : "smooth",
        }),
      150,
    );
    return () => clearTimeout(timer);
  }, [location.hash]);
  const [confirmation, setConfirmation] = useState(""),
    [deleting, setDeleting] = useState(false),
    [expanded, setExpanded] = useState(false),
    [pending, setPending] = useState(false),
    [exporting, setExporting] = useState(false),
    [note, setNote] = useState(""),
    [deletionError, setDeletionError] = useState(""),
    [error, setError] = useState("");
  const safety = useRef(null);
  useEffect(() => {
    if (expanded) requestAnimationFrame(() => moveViewport(safety.current, { nearest: true }));
  }, [expanded]);
  const phrase = `DELETE ${character?.public_id || user?.id || ""}`;
  async function leave() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await signOut();
    } catch (failure) {
      setError(failure.message || "Could not log out. Please try again.");
    } finally {
      setPending(false);
    }
  }
  async function download() {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      const tables = ["Character", "Goal", "Devotion", "ActivityLog"];
      const results = await Promise.all(
        tables.map((name) => db.entities[name].filter({ user_id: user.id })),
      );
      const data = {
        format: "salt-light-account-export-v1",
        exported_at: new Date().toISOString(),
        account: { email: user.email, metadata: user.user_metadata },
        ...Object.fromEntries(tables.map((name, index) => [name, results[index]])),
      };
      const url = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
        ),
        a = document.createElement("a");
      a.href = url;
      a.download = "salt-light-my-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote("Your personal record has been downloaded.");
    } catch (failure) {
      setError(failure.message || "Your data couldn’t be downloaded.");
    } finally {
      setExporting(false);
    }
  }
  async function deleteAccount() {
    if (deleting || confirmation !== phrase || isDemo()) return;
    setDeleting(true);
    setDeletionError("");
    try {
      const { data, error: failure } = await supabase.functions.invoke("delete-account", {
        body: { confirmation },
      });
      if (failure) {
        let detail;
        try {
          detail = await failure.context?.json();
        } catch {}
        throw new Error(
          detail?.error ||
            "Account deletion isn’t available on this server yet. Your account has not been deleted.",
        );
      }
      if (data?.deleted !== true)
        throw new Error(
          "The server did not confirm deletion. Your account has not been marked deleted.",
        );
      await finishAccountDeletion();
    } catch (failure) {
      setDeletionError(failure.message || "Your account couldn’t be deleted.");
    } finally {
      setDeleting(false);
    }
  }
  return (
    <div className="atelier-page settings-page">
      <ChapterIntro eyebrow="Make Yourself At Home" title="Settings">
        A few small choices. An adventure that feels like you.
      </ChapterIntro>
      <div className="settings-hub">
        <div className="settings-main">
          <BiblePreferences />
          <FeedbackForm />
        </div>
        <aside className="settings-account" id="account">
          <section className="settings-passport">
            <span className="settings-card-label">
              <Shield size={12} /> Your Account
            </span>
            <div className="settings-player">
              <div className="settings-player-crest">
                <RpgIcon src={job.icon} size={62} />
                <b>Lv {levelInfo.level}</b>
              </div>
              <div>
                <h2>{character?.name || user?.user_metadata?.full_name || "Traveller"}</h2>
                <span>{job.name}</span>
              </div>
            </div>
            <span className="settings-passport-id">{character?.public_id || user?.id}</span>
            <p className="settings-email">{user?.email}</p>
            <span className="settings-connection">
              <i />
              {isDemo() ? "Local Preview" : "Connected with Google"}
            </span>
            <div className="settings-account-actions">
              <ActionButton
                icon={Download}
                className="quiet settings-export"
                pending={exporting}
                onClick={download}
              >
                Download My Data
              </ActionButton>
              <p>Your goals, reflections, character, and activity.</p>
              <ActionButton
                icon={LogOut}
                className="quiet settings-logout"
                pending={pending}
                onClick={leave}
              >
                {isDemo() ? "Exit Preview" : "Log Out"}
              </ActionButton>
            </div>
            <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
            <StatusNote error onDismiss={() => setError("")}>
              {error}
            </StatusNote>
          </section>
          <section ref={safety} className="settings-safety" data-expanded={expanded}>
            <button
              className="open-account-delete"
              aria-expanded={expanded}
              aria-controls="account-safety-details"
              onClick={() => {
                setExpanded(!expanded);
                setConfirmation("");
              }}
            >
              <span className="settings-safety-icon">
                <ShieldCheck size={20} />
              </span>
              <span>
                <strong>Account Safety</strong>
                <small>Manage Account Deletion</small>
              </span>
              <ChevronDown size={15} />
            </button>
            {expanded && (
              <div className="account-delete-confirm" id="account-safety-details">
                <p>
                  Deletion permanently removes your account, goals, reflections, character,
                  activity, and connections. Download a copy first if you want to keep your story.
                </p>
                <label className="folio-field">
                  Type <strong>{phrase}</strong>
                  <input
                    aria-label="Account deletion confirmation"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={deleting || isDemo()}
                  />
                </label>
                <HoldButton
                  disabled={confirmation !== phrase || isDemo()}
                  pending={deleting}
                  onCommit={deleteAccount}
                />
                {isDemo() && <small>Account deletion is unavailable in preview.</small>}
                <button
                  type="button"
                  className="cancel-account-delete"
                  disabled={deleting}
                  onClick={() => {
                    setExpanded(false);
                    setConfirmation("");
                  }}
                >
                  Keep My Account
                </button>
              </div>
            )}
            <StatusNote error onDismiss={() => setDeletionError("")}>
              {deletionError}
            </StatusNote>
          </section>
        </aside>
      </div>
    </div>
  );
}
