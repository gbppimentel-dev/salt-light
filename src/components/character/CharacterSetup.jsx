import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Sparkles, Zap } from "lucide-react";
import { useRef, useState } from "react";
import RpgIcon from "./RpgIcon";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";

export default function CharacterSetup({ onSetup }) {
  const [name, setName] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const input = useRef(null),
    lock = useRef(false),
    reduce = useReducedMotion();
  return (
    <div className="adventure-setup">
      <motion.section
        className="adventure-setup-card"
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="setup-portrait">
          <i />
          <RpgIcon src="/rpg/v2/jobs/seeker.png" size={110} eager />
          <span>Level 1</span>
        </div>
        <p className="atelier-eyebrow">A New Adventure</p>
        <h1>
          Every Hero Starts
          <br />
          <em>Somewhere.</em>
        </h1>
        <p>Start as a Seeker. Turn small intentions into quests, and grow into your own calling.</p>
        <div className="setup-starting-kit" aria-label="Your starting kit">
          <span>
            <RpgIcon src="/rpg/v2/equipment/wooden_sword.png" size={29} />
            Wooden Sword
          </span>
          <span>
            <BookOpen size={15} />
            <b>1</b> Skill Point
          </span>
          <span>
            <Zap size={15} />
            <b>0</b> XP
          </span>
        </div>
        <form
          noValidate
          onSubmit={async (event) => {
            event.preventDefault();
            if (lock.current) return;
            if (!name.trim()) {
              setError("Choose a name to begin.");
              input.current?.focus();
              return;
            }
            lock.current = true;
            setPending(true);
            setError("");
            try {
              await onSetup(name.trim());
            } catch (failure) {
              setError(failure.message || "Your character couldn’t be created. Please try again.");
            } finally {
              lock.current = false;
              setPending(false);
            }
          }}
        >
          <label className="folio-field">
            What Should We Call You?
            <input
              ref={input}
              aria-label="Character name"
              value={name}
              maxLength={40}
              autoComplete="nickname"
              placeholder="Your character’s name"
              disabled={pending}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
            />
          </label>
          <StatusNote error>{error}</StatusNote>
          <ActionButton type="submit" pending={pending} icon={ArrowRight}>
            Begin My Journey
          </ActionButton>
        </form>
        <span className="setup-small-print">
          <Sparkles size={12} />
          You can make it more you as you go.
        </span>
      </motion.section>
    </div>
  );
}
