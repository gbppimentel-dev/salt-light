import { useRef, useState } from "react";
import {
  Check,
  Copy,
  Trophy,
  Zap,
  HeartHandshake,
  Search,
  Send,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCharacter } from "@/hooks/useCharacter";
import useCommunity from "@/hooks/useCommunity";
import { relationshipFor, validateFriendTarget } from "@/lib/community";
import { EQUIPMENT, getJobById } from "@/lib/game-data";
import RpgIcon from "./RpgIcon";
import { ActionButton, EmptyChapter, StatusNote } from "@/components/ui/Atelier";
import "@/styles/community.css";

export function TravellerCard({ profile, children, caption = "Fellow Traveller" }) {
  const job = getJobById(profile?.current_job);
  const gear = EQUIPMENT.filter((item) => profile?.equipped_items?.includes(item.id));
  return (
    <article className="traveller-card">
      <div className="traveller-portrait">
        <RpgIcon src={job.icon} size={52} />
        <span>{profile?.level || "—"}</span>
      </div>
      <div className="traveller-identity">
        <span>{caption}</span>
        <h3>{profile?.name || "Profile Unavailable"}</h3>
        <p>{profile ? job.name : "This connection is saved. The profile couldn’t refresh."}</p>
        {profile && (
          <div className="traveller-player-stats">
            {typeof profile.goals_completed === "number" && (
              <span>
                <Trophy size={10} />
                {profile.goals_completed} goals
              </span>
            )}
            {typeof profile.total_xp === "number" && (
              <span>
                <Zap size={10} />
                {profile.total_xp} XP
              </span>
            )}
            <span>{gear.length} equipped</span>
          </div>
        )}
        {profile && (
          <div className="traveller-gear">
            {gear.slice(0, 4).map((item) => (
              <RpgIcon key={item.id} src={item.icon} size={24} />
            ))}
            <small>{profile.public_id}</small>
          </div>
        )}
      </div>
      {children && <div className="traveller-actions">{children}</div>}
    </article>
  );
}

export default function FriendsPanel({ compact = false }) {
  const { character } = useCharacter();
  const community = useCommunity();
  const [tab, setTab] = useState("friends"),
    [term, setTerm] = useState(""),
    [result, setResult] = useState(null),
    [searching, setSearching] = useState(false),
    [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [removing, setRemoving] = useState(null);
  const generation = useRef(0);
  async function find(event) {
    event?.preventDefault();
    if (searching || !term.trim()) return;
    setSearching(true);
    setError("");
    setNote("");
    setResult(null);
    const turn = ++generation.current;
    try {
      const profile = await community.search(term);
      if (turn !== generation.current) return;
      if (!profile)
        throw new Error("No traveller found. Double-check the Public ID with your friend.");
      validateFriendTarget(community.user.id, profile);
      setResult(profile);
    } catch (failure) {
      if (turn === generation.current) setError(failure.message);
    } finally {
      if (turn === generation.current) setSearching(false);
    }
  }
  async function act(payload, message) {
    setError("");
    try {
      await community.action.mutateAsync(payload);
      setNote(message);
      setRemoving(null);
    } catch (failure) {
      setError(failure.message || "The connection couldn’t be updated.");
    }
  }
  const currentRelation = result
    ? relationshipFor(community.rows, community.user?.id, result.targetUserId)
    : null;
  const list = compact
    ? community.friends.slice(0, 3)
    : tab === "friends"
      ? community.friends
      : tab === "incoming"
        ? community.incoming
        : community.outgoing;
  async function copy() {
    try {
      await navigator.clipboard.writeText(character?.public_id || "");
      setNote("Your Public ID is copied. Share it with a friend.");
    } catch {
      setError("Copy isn’t available. You can select the ID directly.");
    }
  }
  return (
    <div
      id={compact ? undefined : "connections"}
      className={`community-workspace${compact ? " community-workspace--compact" : ""}`}
    >
      <section className="connection-desk">
        <div className="connection-id">
          <div>
            <p className="atelier-eyebrow">Find Your Party</p>
            <h2>Invite a Companion</h2>
            <p>Find a friend by their Public ID.</p>
          </div>
          <div>
            <span>Your Public ID</span>
            <code>{character?.public_id || "Preparing Your ID"}</code>
            <button
              aria-label="Copy your public ID"
              onClick={copy}
              disabled={!character?.public_id}
            >
              <Copy size={14} />
            </button>
          </div>
        </div>
        <form onSubmit={find} className="connection-search">
          <Search size={16} />
          <input
            aria-label="Friend Public ID"
            placeholder="SL-…"
            value={term}
            maxLength={60}
            onChange={(event) => {
              generation.current++;
              setSearching(false);
              setTerm(event.target.value.toUpperCase());
              setResult(null);
              setError("");
            }}
          />
          <ActionButton type="submit" icon={Search} pending={searching} disabled={!term.trim()}>
            Find Friend
          </ActionButton>
        </form>
        <StatusNote error onDismiss={() => setError("")}>
          {error}
        </StatusNote>
        <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
        {result && (
          <TravellerCard profile={result} caption="A Familiar Light">
            <ActionButton
              icon={Send}
              pending={community.action.isPending}
              disabled={["pending", "accepted"].includes(currentRelation?.status)}
              onClick={() =>
                act(
                  { type: "send", target: result },
                  `An invitation is on its way to ${result.name}.`,
                )
              }
            >
              {currentRelation?.status === "accepted"
                ? "Already Connected"
                : currentRelation?.status === "pending"
                  ? "Invitation Pending"
                  : "Send Invitation"}
            </ActionButton>
          </TravellerCard>
        )}
      </section>
      <section className="connections-collection">
        {!compact ? (
          <div className="folio-tabs" role="group" aria-label="Community connections">
            {[
              ["friends", "Your Circle", Users, community.friends.length],
              ["incoming", "Invitations", HeartHandshake, community.incoming.length],
              ["outgoing", "Sent", Send, community.outgoing.length],
            ].map(([id, label, Icon, count]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id);
                  setRemoving(null);
                }}
              >
                <Icon size={14} />
                {label}
                <b>{count}</b>
              </button>
            ))}
          </div>
        ) : (
          <div className="connections-compact-heading">
            <span>Your Circle · {community.friends.length}</span>
            <Link to="/mail">View All Connections ↗</Link>
          </div>
        )}
        {community.isLoading ? (
          <div className="empty-chapter" role="status">
            <span className="loading-orbit" aria-label="Loading connections" />
          </div>
        ) : community.error ? (
          <EmptyChapter
            icon={Users}
            title="Your Circle Couldn’t Refresh"
            action={
              <ActionButton className="quiet" onClick={community.refetch}>
                Try Again
              </ActionButton>
            }
          >
            Your saved connections are still there.
          </EmptyChapter>
        ) : list.length ? (
          <div className="traveller-grid">
            {list.map((row) => {
              const other =
                  row.requester_id === community.user.id ? row.addressee_id : row.requester_id,
                profile = community.profilesById[other],
                incoming = row.addressee_id === community.user.id && row.status === "pending";
              return (
                <div key={row.id}>
                  <TravellerCard
                    profile={profile}
                    caption={
                      row.status === "accepted"
                        ? "Fellow Traveller"
                        : incoming
                          ? "Would Like to Walk Alongside You"
                          : "Invitation Sent"
                    }
                  >
                    {incoming ? (
                      <>
                        <ActionButton
                          icon={Check}
                          pending={
                            community.action.isPending && community.action.variables?.id === row.id
                          }
                          disabled={community.action.isPending}
                          onClick={() =>
                            act(
                              { type: "respond", id: row.id, status: "accepted" },
                              "Your circle has a little more light.",
                            )
                          }
                        >
                          Accept
                        </ActionButton>
                        <button
                          className="connection-decline"
                          aria-label={`Decline invitation from ${profile?.name || "this traveller"}`}
                          disabled={community.action.isPending}
                          onClick={() =>
                            act(
                              { type: "respond", id: row.id, status: "declined" },
                              "Invitation declined.",
                            )
                          }
                        >
                          <X size={15} />
                        </button>
                      </>
                    ) : (
                      <button
                        className="connection-decline"
                        aria-label={
                          row.status === "accepted"
                            ? `Remove ${profile?.name || "friend"}`
                            : "Cancel sent invitation"
                        }
                        disabled={community.action.isPending}
                        onClick={() => setRemoving(removing === row.id ? null : row.id)}
                      >
                        {row.status === "accepted" ? <UserMinus size={15} /> : <X size={15} />}
                      </button>
                    )}
                  </TravellerCard>
                  {removing === row.id && (
                    <div className="connection-remove">
                      <p>
                        {row.status === "accepted"
                          ? "Remove this traveller from your circle?"
                          : "Cancel this invitation?"}
                      </p>
                      <ActionButton className="quiet" onClick={() => setRemoving(null)}>
                        Keep
                      </ActionButton>
                      <ActionButton
                        className="danger"
                        pending={community.action.isPending}
                        onClick={() =>
                          act(
                            { type: "remove", id: row.id },
                            row.status === "accepted"
                              ? "Connection removed."
                              : "Invitation cancelled.",
                          )
                        }
                      >
                        {row.status === "accepted" ? "Remove" : "Cancel Invitation"}
                      </ActionButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyChapter
            icon={HeartHandshake}
            title={
              tab === "incoming"
                ? "A Little Quiet in the Inbox"
                : tab === "outgoing"
                  ? "No Invitations Waiting"
                  : "Make Room for Someone"
            }
          >
            {tab === "incoming"
              ? "New invitations will find their way here."
              : tab === "outgoing"
                ? "Find a familiar face and invite them to your circle."
                : "A Public ID is all you need to begin. Search for someone above."}
          </EmptyChapter>
        )}
      </section>
    </div>
  );
}
