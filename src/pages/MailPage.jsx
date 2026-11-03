import { HeartHandshake, Plus, ArrowRight, Users, Mail } from "lucide-react";
import FriendsPanel from "@/components/character/FriendsPanel";
import RpgIcon from "@/components/character/RpgIcon";
import { ChapterIntro, Reveal } from "@/components/ui/Atelier";
import { useCharacter } from "@/hooks/useCharacter";
import useCommunity from "@/hooks/useCommunity";
import { getJobById } from "@/lib/game-data";
import "@/styles/community.css";
export default function MailPage() {
  const { character } = useCharacter();
  const community = useCommunity();
  const invite = () => {
    document.querySelector(".connection-search input")?.focus();
    document.querySelector(".connection-desk")?.scrollIntoView({
      block: "center",
      behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth",
    });
  };
  return (
    <div className="atelier-page community-page">
      <ChapterIntro eyebrow="Better With Companions" title="Community" icon={HeartHandshake}>
        Your party starts with a small invitation.
      </ChapterIntro>
      <Reveal className="party-camp">
        <span className="party-lobby-sign">
          <i /> PARTY LOBBY
        </span>
        <div className="party-camp-copy">
          <span className="atelier-eyebrow">Your Party</span>
          <h2>Your Party. Your People.</h2>
          <p>
            “Two are better than one.” <small>Ecclesiastes 4:9</small>
          </p>
          <div className="party-counts">
            <span>
              <Users size={13} />
              <b>{community.friends.length}</b> Companions
            </span>
            <span>
              <Mail size={13} />
              <b>{community.incoming.length}</b> Invitations
            </span>
          </div>
        </div>
        <div className="party-lineup">
          <div className="party-member">
            <div>
              <RpgIcon src={getJobById(character?.current_job || "seeker").icon} size={61} />
            </div>
            <span>You</span>
          </div>
          {community.friends.slice(0, 3).map((row) => {
            const id =
                row.requester_id === community.user?.id ? row.addressee_id : row.requester_id,
              profile = community.profilesById[id];
            return (
              <a href="#connections" key={row.id} className="party-member">
                <div>
                  <RpgIcon src={getJobById(profile?.current_job || "seeker").icon} size={54} />
                </div>
                <span>{profile?.name || "Companion"}</span>
              </a>
            );
          })}
          <button className="party-member party-invite" onClick={invite}>
            <div>
              <Plus size={24} />
            </div>
            <span>
              Invite Friend <ArrowRight size={10} />
            </span>
          </button>
        </div>
      </Reveal>
      <FriendsPanel />
    </div>
  );
}
