import Tooltip from "@/components/ui/tooltip";
import { celebrate } from "@/lib/celebrations";
import { moveViewport } from "@/lib/viewport";
import ChoiceSelect from "@/components/ui/ChoiceSelect";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  Feather,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import db from "@/api/db";
import { useAuth } from "@/lib/AuthContext";
import { isDemo } from "@/lib/demo";
import { EQUIPMENT, SKILLS, TITLES, getJobById, getTitle } from "@/lib/game-data";
import { PROFILE_PALETTES, renderJourneyCard } from "@/lib/journey-card";
import { useCharacter } from "@/hooks/useCharacter";
import RpgIcon from "@/components/character/RpgIcon";
import CharacterSetup from "@/components/character/CharacterSetup";
import EquipmentGrid from "@/components/character/EquipmentGrid";
import VocationStudio from "@/components/character/VocationStudio";
import FriendsPanel from "@/components/character/FriendsPanel";
import AnimatedNumber from "@/components/dashboard/AnimatedNumber";
import {
  ActionButton,
  ChapterIntro,
  EmptyChapter,
  Reveal,
  StatusNote,
} from "@/components/ui/Atelier";
import "@/styles/journey.css";

export default function CharacterPage() {
  const {
    character,
    levelInfo,
    achievementState,
    isLoading,
    error,
    refetch,
    createCharacter,
    toggleEquip,
    buyEquipment,
    unlockSkill,
    changeJob,
  } = useCharacter();
  const { user } = useAuth();
  const client = useQueryClient();
  const initial =
    user?.user_metadata?.journey_profile ||
    (() => {
      try {
        return JSON.parse(localStorage.getItem(`salt-light-profile-${user?.id}`)) || {};
      } catch {
        return {};
      }
    })();
  const [profile, setProfile] = useState(initial),
    [customizing, setCustomizing] = useState(false),
    [name, setName] = useState(""),
    [bio, setBio] = useState(initial.bio || ""),
    [palette, setPalette] = useState(initial.palette || "forest"),
    [title, setTitle] = useState(initial.title || ""),
    [featured, setFeatured] = useState(initial.featured || []),
    [pending, setPending] = useState(false),
    [failure, setFailure] = useState(""),
    [note, setNote] = useState("");
  const [spoilers, setSpoilers] = useState(false),
    [focusedItem, setFocusedItem] = useState(null),
    [badgeSearch, setBadgeSearch] = useState(""),
    [badgeLimit, setBadgeLimit] = useState(24),
    [cardPending, setCardPending] = useState(false),
    [effects, setEffects] = useState(false);
  const customizer = useRef(null),
    customizeTrigger = useRef(null),
    nameInput = useRef(null),
    badgeSearchInput = useRef(null);
  useEffect(() => {
    if (customizing) {
      setName(character?.name || "");
      const frame = requestAnimationFrame(() => {
        nameInput.current?.focus({ preventScroll: true });
        moveViewport(customizer.current, { nearest: true });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [customizing, character?.name]);
  function closeCustomization() {
    setCustomizing(false);
    requestAnimationFrame(() => {
      customizeTrigger.current?.focus({ preventScroll: true });
      moveViewport(customizeTrigger.current, { nearest: true });
    });
  }
  if (isLoading)
    return (
      <div className="empty-state" role="status">
        <span className="loading-orbit" aria-label="Loading journey" />
      </div>
    );
  if (error)
    return (
      <EmptyChapter
        icon={Compass}
        title="Your Journey Couldn’t Load"
        action={<ActionButton onClick={refetch}>Try Again</ActionButton>}
      />
    );
  if (!character) return <CharacterSetup onSetup={createCharacter} />;
  const job = getJobById(character.current_job),
    ink =
      PROFILE_PALETTES.find((item) => item.id === (profile.palette || "forest"))?.ink ||
      PROFILE_PALETTES[0].ink;
  const gear = EQUIPMENT.filter((item) => character.equipped_items?.includes(item.id));
  const learned = SKILLS.filter((item) => character.unlocked_skills?.includes(item.id));
  const earned = achievementState.evaluated.filter((item) => item.unlocked);
  const matchingEarned = earned.filter((item) =>
    `${item.name} ${item.description}`.toLowerCase().includes(badgeSearch.toLowerCase()),
  );
  const favourites = (profile.featured || [])
    .map((id) => earned.find((item) => item.id === id))
    .filter(Boolean);
  const progress = Math.round((levelInfo.currentXP / levelInfo.neededXP) * 100);
  async function saveProfile(event) {
    event.preventDefault();
    if (pending || !name.trim()) return;
    setPending(true);
    setFailure("");
    const next = {
      bio: bio.trim().slice(0, 180),
      palette,
      title: title || getTitle(levelInfo.level),
      featured: featured.filter((id) => earned.some((item) => item.id === id)).slice(0, 3),
    };
    let nameSaved = false;
    try {
      await db.entities.Character.update(character.id, { name: name.trim().slice(0, 40) });
      nameSaved = true;
      if (!isDemo()) {
        const result = await db.auth.updateUser({
          data: { ...(user.user_metadata || {}), journey_profile: next },
        });
        if (result.error) throw result.error;
      }
      localStorage.setItem(`salt-light-profile-${user.id}`, JSON.stringify(next));
      setProfile(next);

      setCustomizing(false);
      await client.invalidateQueries({ queryKey: ["character"] });
      requestAnimationFrame(() => {
        customizeTrigger.current?.focus({ preventScroll: true });
        moveViewport(document.querySelector(".journey-identity"), { nearest: true });
      });
      celebrate({
        kind: "profile",
        title: "Ready to Shine!",
        label: "CHARACTER CARD SAVED",
        art: job.icon,
        description: `${next.featured.length} ${next.featured.length === 1 ? "medal" : "medals"} on display · ${PROFILE_PALETTES.find((item) => item.id === palette)?.name}`,
      });
    } catch (err) {
      if (nameSaved) await db.entities.Character.update(character.id, { name: character.name });
      setFailure(err.message || "Could not update your profile.");
    } finally {
      setPending(false);
    }
  }
  async function shareCard() {
    if (cardPending) return;
    setCardPending(true);
    setFailure("");
    try {
      const href = await renderJourneyCard(character, profile);
      const link = document.createElement("a");
      link.href = href;
      link.download = `${character.name.replace(/[^a-z0-9-]/gi, "-")}-salt-light.png`;
      link.click();
    } catch {
      setFailure("Your card couldn’t render. Please try again once the artwork has loaded.");
    } finally {
      setCardPending(false);
    }
  }
  async function copyID() {
    try {
      await navigator.clipboard.writeText(character.public_id || "");
      setNote("Your Public ID is copied.");
    } catch {
      setFailure("Copy isn’t available. You can select your Public ID below.");
    }
  }
  return (
    <div className="atelier-page journey-page">
      <ChapterIntro
        eyebrow="A Person · A Calling · A Story"
        title="My Journey"
        art={job.icon}
        icon={Compass}
        actions={
          <>
            <ActionButton
              icon={Pencil}
              className="quiet"
              disabled={pending}
              aria-expanded={customizing}
              aria-controls="journey-profile-customizer"
              onClick={(event) => {
                customizeTrigger.current = event.currentTarget;
                if (!customizing) {
                  setBio(profile.bio || "");
                  setPalette(profile.palette || "forest");
                  setTitle(profile.title || getTitle(levelInfo.level));
                  setFeatured(
                    (profile.featured?.length
                      ? profile.featured
                      : earned.slice(-3).map((item) => item.id)
                    )
                      .filter((id) => earned.some((item) => item.id === id))
                      .slice(0, 3),
                  );
                  setBadgeSearch("");
                  setBadgeLimit(24);
                }
                setCustomizing(!customizing);
              }}
            >
              Make It Yours
            </ActionButton>
            <ActionButton icon={Download} pending={cardPending} onClick={shareCard}>
              Journey Card
            </ActionButton>
          </>
        }
      >
        A growing collection of the things you practice, the tools you carry, and the person you’re
        becoming.
      </ChapterIntro>
      <StatusNote error onDismiss={() => setFailure("")}>
        {failure}
      </StatusNote>
      <StatusNote onDismiss={() => setNote("")}>{note}</StatusNote>
      <Reveal className="journey-identity" style={{ "--profile-ink": ink }}>
        <svg className="profile-contours" viewBox="0 0 1000 300" fill="none" aria-hidden="true">
          <path
            d="M200 360C400 60 700 390 1040 50M200 340C400 40 700 370 1040 30M200 320C400 20 700 350 1040 10"
            stroke="currentColor"
          />
          <circle cx="820" cy="90" r="140" stroke="currentColor" />
          <circle cx="820" cy="90" r="118" stroke="currentColor" />
        </svg>
        <div className="profile-portrait">
          <RpgIcon src={job.icon} size={120} eager />
          <span className="profile-level">
            <small>Level</small>
            <strong>{levelInfo.level}</strong>
          </span>
        </div>
        <div className="profile-identity-copy">
          <p>{profile.title || getTitle(levelInfo.level)}</p>
          <h2>{character.name}</h2>
          <h3>
            {job.name}
            <span>Current Job</span>
          </h3>
          <p className="profile-bio">
            {profile.bio ||
              "A little more faith, a little more courage. One meaningful step at a time."}
          </p>
          <div className="profile-public-id">
            <span>Public ID</span>
            <code>{character.public_id || "Preparing Your ID"}</code>
            <button aria-label="Copy public ID" onClick={copyID} disabled={!character.public_id}>
              <Copy size={13} />
            </button>
          </div>
        </div>
        <div className="profile-featured">
          <Link className="profile-trophies-link" to="/achievements">
            <Trophy size={13} /> Trophy Shelf ↗
          </Link>
          {(favourites.length ? favourites : earned.slice(-3)).map((item) => (
            <Tooltip
              key={item.id}
              content={
                <>
                  <strong>{item.name}</strong>
                  <br />
                  {item.description}
                </>
              }
            >
              <Link to="/achievements" aria-label={item.name}>
                <RpgIcon src={item.icon} size={58} />
              </Link>
            </Tooltip>
          ))}
          {!earned.length && <Feather size={45} strokeWidth={0.8} />}
        </div>
      </Reveal>
      {customizing && (
        <form
          ref={customizer}
          id="journey-profile-customizer"
          className="profile-customizer folio"
          onSubmit={saveProfile}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented && !pending) {
              event.preventDefault();
              closeCustomization();
            }
          }}
        >
          <div className="folio-heading">
            <h2>A Little More You</h2>
            <button
              type="button"
              aria-label="Close profile customization"
              disabled={pending}
              onClick={closeCustomization}
            >
              <X size={17} />
            </button>
          </div>
          <div className="folio-fields">
            <label className="folio-field">
              Your Name
              <input
                ref={nameInput}
                aria-label="Character name"
                value={name}
                maxLength={40}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <label className="folio-field">
              Earned Title
              <ChoiceSelect
                aria-label="Profile title"
                value={title || getTitle(levelInfo.level)}
                onChange={(event) => setTitle(event.target.value)}
              >
                {TITLES.filter((item) => item.level <= levelInfo.level).map((item) => (
                  <option key={item.title} value={item.title}>
                    {item.title}
                  </option>
                ))}
              </ChoiceSelect>
            </label>
          </div>
          <label className="folio-field">
            A Few Words About Your Journey
            <textarea
              aria-label="Profile biography"
              value={bio}
              maxLength={180}
              onChange={(event) => setBio(event.target.value)}
              rows={2}
            />
            <small>{bio.length}/180</small>
          </label>
          <div className="profile-palette-picker" role="group" aria-label="Profile card palette">
            {PROFILE_PALETTES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={palette === item.id}
                onClick={() => setPalette(item.id)}
              >
                <i style={{ background: item.ink }} />
                {item.name}
                {palette === item.id && <Check size={12} />}
              </button>
            ))}
          </div>
          <div className="profile-pin-picker">
            <p>
              Your Trophy Shelf <small>{featured.length}/3 pinned</small>
            </p>
            <div className="profile-pin-slots">
              {Array.from({ length: 3 }, (_, i) => {
                const medal = earned.find((item) => item.id === featured[i]);
                return (
                  <button
                    type="button"
                    key={i}
                    aria-label={
                      medal
                        ? `Remove ${medal.name} from display`
                        : `Choose a medal for showcase slot ${i + 1}`
                    }
                    disabled={pending}
                    onClick={() => {
                      if (medal) setFeatured((old) => old.filter((id) => id !== medal.id));
                      else {
                        badgeSearchInput.current?.focus({ preventScroll: true });
                        moveViewport(badgeSearchInput.current, { nearest: true });
                      }
                    }}
                  >
                    {medal ? (
                      <>
                        <RpgIcon src={medal.icon} size={46} />
                        <strong>{medal.name}</strong>
                        <X size={12} />
                      </>
                    ) : (
                      <>
                        <Plus size={24} />
                        <span>Pin a Medal</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <label className="folio-search">
              <Trophy size={14} />
              <input
                ref={badgeSearchInput}
                aria-label="Find an earned milestone"
                placeholder="Find your favourite medal…"
                value={badgeSearch}
                onChange={(event) => {
                  setBadgeSearch(event.target.value);
                  setBadgeLimit(24);
                }}
              />
            </label>
            <div>
              {matchingEarned.slice(0, badgeLimit).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-label={`Feature ${item.name}`}
                  disabled={pending || (featured.length >= 3 && !featured.includes(item.id))}
                  aria-pressed={featured.includes(item.id)}
                  onClick={() =>
                    setFeatured((old) =>
                      old.includes(item.id)
                        ? old.filter((id) => id !== item.id)
                        : old.length < 3
                          ? [...old, item.id]
                          : old,
                    )
                  }
                >
                  <RpgIcon src={item.icon} size={37} />
                  <span>
                    {item.name}
                    <small>{item.reference || item.rarity}</small>
                  </span>
                  <i>{featured.includes(item.id) ? <Check size={12} /> : <Plus size={12} />}</i>
                </button>
              ))}
            </div>
            {!matchingEarned.length && (
              <p className="profile-medal-empty" role="status">
                {earned.length
                  ? "No earned medals match that search. Try another name."
                  : "Your earned milestones will appear here, ready for your trophy shelf."}
              </p>
            )}
            {matchingEarned.length > badgeLimit && (
              <button
                type="button"
                className="text-link"
                onClick={() => setBadgeLimit(badgeLimit + 24)}
              >
                More Medals
              </button>
            )}
          </div>
          <div className="profile-customizer-footer">
            <ActionButton className="quiet" onClick={closeCustomization} disabled={pending}>
              Cancel
            </ActionButton>
            <ActionButton type="submit" icon={Check} pending={pending}>
              Save Profile
            </ActionButton>
          </div>
        </form>
      )}
      <section className="journey-progression">
        <div className="journey-level-path">
          <div>
            <span>Experience</span>
            <strong>
              <AnimatedNumber value={levelInfo.currentXP} />
              <small>/ {levelInfo.neededXP} XP</small>
            </strong>
            <span>
              Level {levelInfo.level + 1}
              <i>↗</i>
            </span>
          </div>
          <div
            className="journey-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label="Experience toward next level"
          >
            <span style={{ "--fill": `${progress}%` }} />
          </div>
          <p>{levelInfo.neededXP - levelInfo.currentXP} XP to your next level</p>
        </div>
        <dl className="journey-stat-ledger">
          {[
            [Zap, "Total XP", character.total_xp || 0],
            [Sparkles, "Current Faith", character.faith || 0],
            [Trophy, "Goals Completed", character.goals_completed || 0],
            [BookOpen, "Skill Points", character.skill_points || 0],
          ].map(([Icon, label, value], index) => (
            <div key={label}>
              <dt>
                <Icon size={13} />
                {label}
              </dt>
              <dd>
                <AnimatedNumber value={value} delay={index * 0.07} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <nav className="journey-section-links" aria-label="Journey sections">
        <a
          href="#vocation"
          onClick={(event) => {
            event.preventDefault();
            moveViewport(document.getElementById("vocation"), { extra: 80 });
          }}
        >
          <Compass size={15} />
          Jobs & Skills
        </a>
        <a
          href="#equipment"
          onClick={(event) => {
            event.preventDefault();
            moveViewport(document.getElementById("equipment"), { extra: 80 });
          }}
        >
          <Shield size={15} />
          Equipment
        </a>
        <a
          href="#companions"
          onClick={(event) => {
            event.preventDefault();
            moveViewport(document.getElementById("companions"), { extra: 80 });
          }}
        >
          <Users size={15} />
          Companions
        </a>
      </nav>
      <Reveal className="journey-loadout">
        <div className="folio-heading">
          <div>
            <p className="atelier-eyebrow">What You Carry</p>
            <h2>Ready for the Road</h2>
          </div>
          <span>{gear.length} of 6 Slots</span>
          <button
            className="loadout-effects-toggle"
            aria-expanded={effects}
            onClick={() => setEffects(!effects)}
          >
            {effects ? "Close Effects" : "Active Effects"}
          </button>
        </div>
        <div className="loadout-rail">
          {Array.from({ length: 6 }, (_, index) => {
            const item = gear[index];
            return item ? (
              <button
                key={item.id}
                className="loadout-slot"
                onClick={() => setFocusedItem({ id: item.id, key: Date.now() })}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <RpgIcon src={item.icon} size={60} />
                <strong>{item.name}</strong>
                <small>{item.type}</small>
              </button>
            ) : (
              <a key={index} href="#equipment" className="loadout-slot" data-empty="true">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <Plus size={24} strokeWidth={1} />
                <strong>Room for More</strong>
                <small>Choose Equipment</small>
              </a>
            );
          })}
        </div>
        {effects && (
          <div className="journey-effects">
            <div>
              <h3>
                <Compass size={14} />
                {job.name}
              </h3>
              {job.bonuses.map((bonus) => (
                <p key={bonus}>{bonus}</p>
              ))}
            </div>
            {gear
              .filter((item) => item.passive)
              .map((item) => (
                <div key={item.id}>
                  <h3>
                    <RpgIcon src={item.icon} size={25} />
                    {item.name}
                  </h3>
                  <p>{item.passive}</p>
                </div>
              ))}
            {learned.map((skill) => (
              <div key={skill.id}>
                <h3>
                  <RpgIcon src={skill.icon} size={25} />
                  {skill.name}
                </h3>
                <p>{skill.description}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>
      <div className="journey-discovery">
        <button type="button" aria-pressed={spoilers} onClick={() => setSpoilers(!spoilers)}>
          {spoilers ? <EyeOff size={14} /> : <Eye size={14} />}{" "}
          {spoilers ? "Hide Spoilers" : "Reveal All Content"}
        </button>
      </div>
      <Reveal>
        <VocationStudio
          character={character}
          spoilers={spoilers}
          onChangeJob={changeJob}
          onUnlockSkill={unlockSkill}
        />
      </Reveal>
      <Reveal>
        <EquipmentGrid
          character={character}
          spoilers={spoilers}
          focusedItem={focusedItem}
          onEquip={toggleEquip}
          onBuy={buyEquipment}
        />
      </Reveal>
      <Reveal className="journey-companions" id="companions">
        <div className="folio-heading">
          <div>
            <p className="atelier-eyebrow">Better Alongside One Another</p>
            <h2>Fellow Travellers</h2>
          </div>
          <Link to="/mail">Community ↗</Link>
        </div>
        <FriendsPanel compact />
      </Reveal>
    </div>
  );
}
