import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Target,
  BookOpen,
  Swords,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ActionButton } from "@/components/ui/Atelier";
import RpgIcon from "@/components/character/RpgIcon";
import SpringCheck from "@/components/ui/SpringCheck";
const steps = [
  {
    icon: Target,
    title: "Your Real Life. Your Quest.",
    art: "/rpg/v2/equipment/wooden_sword.png",
    copy: "A homework sprint, a tough project, a little act of care. Give it a name and put it on your board.",
    bits: [
      "Daily · small wins",
      "Weekly · bigger plans",
      "Long Term · the long game",
      "Boss Quest · face the hard thing",
    ],
  },
  {
    icon: Check,
    title: "Do the Thing. Feel the Win.",
    art: "/rpg/v2/achievements/goals_1.png",
    copy: "Check off a finished goal. Watch your XP grow and see exactly which jobs, skills, and items boosted your reward.",
    bits: [
      "XP grows your level",
      "Faith powers your equipment",
      "Reopening reverses that goal’s rewards",
    ],
    practice: true,
  },
  {
    icon: BookOpen,
    title: "A Little Time in the Word.",
    art: "/rpg/v2/equipment/devotee_rosary.png",
    copy: "Choose a passage, reflect, and keep your daily devotion streak glowing. Your journal powers your character too.",
    bits: [
      "One rewarded reflection each day",
      "Editing is always welcome",
      "Protection bridges one missed day",
    ],
  },
  {
    icon: Swords,
    title: "Choose Your Job. Build Your Style.",
    art: "/rpg/v2/jobs/warrior.png",
    copy: "At level 5, choose a branch. Warrior tackles tasks, Scholar grows through devotion, and Devotee balances both. Follow the connected job tree as you level up.",
    bits: [
      "Spend SP to learn skills",
      "Pack up to six items",
      "Job branches have their own upgrades",
    ],
  },
  {
    icon: Trophy,
    title: "Small Steps. A Trophy Story.",
    art: "/rpg/v2/achievements/story_ark.svg",
    copy: "Find medals inspired by Bible stories and real habits. Check each requirement, celebrate an unlock, and pin your favourites to your character card.",
    bits: [
      "Browse Stories Along the Way",
      "Show off three earned medals",
      "Download your personal journey card",
    ],
  },
  {
    icon: Users,
    title: "Bring a Friend Along.",
    art: "/rpg/v2/achievements/story_emmaus.svg",
    copy: "Share your Public ID in Community. Invite friends, accept their invitation, and follow each other’s growing characters.",
    bits: [
      "Your reflections stay personal",
      "You choose your circle",
      "Settings keeps account tools together",
    ],
  },
];
export default function TutorialModal({ open, onOpenChange }) {
  const [index, setIndex] = useState(0),
    [checked, setChecked] = useState(false);
  const step = steps[index];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="game-guide-dialog">
        <nav className="game-guide-map" aria-label="Guide steps">
          {steps.map((item, i) => (
            <button
              key={item.title}
              aria-label={`Step ${i + 1}: ${item.title}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => setIndex(i)}
            >
              <item.icon size={18} />
              {i < index && (
                <i>
                  <Check size={9} />
                </i>
              )}
            </button>
          ))}
        </nav>
        <div className="game-guide-scene" key={`art-${index}`}>
          <span className="guide-orbit" />
          <RpgIcon src={step.art} size={104} />
          <b>{String(index + 1).padStart(2, "0")}</b>
        </div>
        <div key={index} className="game-guide-step">
          <span className="atelier-eyebrow">
            HOW TO PLAY · {index + 1} / {steps.length}
          </span>
          <DialogTitle>{step.title}</DialogTitle>
          <DialogDescription>{step.copy}</DialogDescription>
          <ul>
            {step.bits.map((bit) => (
              <li key={bit}>
                <Shield size={13} />
                {bit}
              </li>
            ))}
          </ul>
          {step.practice && (
            <div className="guide-practice">
              <SpringCheck
                checked={checked}
                onChange={setChecked}
                ariaLabel="Try completing the practice quest"
              />
              <span>
                {checked ? "There it is. A little victory!" : "Try it: finish this practice quest"}
              </span>
              <b>{checked ? "+ GOOD FEELING" : "PRACTICE"}</b>
            </div>
          )}
        </div>
        <footer>
          <button className="text-link" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ArrowLeft size={14} />
            Back
          </button>
          <ActionButton
            icon={index === steps.length - 1 ? Check : ArrowRight}
            onClick={() => (index === steps.length - 1 ? onOpenChange(false) : setIndex(index + 1))}
          >
            {index === steps.length - 1 ? "Let’s Play" : "Next"}
          </ActionButton>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
