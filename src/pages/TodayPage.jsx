import db from "@/api/db";
import CharacterSetup from "@/components/character/CharacterSetup";
import ActivityLog from "@/components/dashboard/ActivityLog";
import DayOverview from "@/components/dashboard/DayOverview";
import JourneySnapshot from "@/components/dashboard/JourneySnapshot";
import GoalAgenda from "@/components/dashboard/GoalAgenda";
import CoverDayOverview from "@/components/cover/CoverDayOverview";
import PullToRefresh from "@/components/layout/PullToRefresh";
import { useCharacter } from "@/hooks/useCharacter";
import { useGoals } from "@/hooks/useGoals";
import useLocalTime from "@/hooks/useLocalTime";
import useCoverScreen from "@/hooks/useCoverScreen";
import { computeCurrentStreak } from "@/lib/achievements";
import { getDashboardGoals, getDayAtmosphere } from "@/lib/dashboard";
import { useQuery } from "@tanstack/react-query";
import { Compass } from "lucide-react";
import "@/styles/today.css";

export default function Dashboard() {
  const cover = useCoverScreen();
  const { character, levelInfo, createCharacter, isLoading, error, refetch } = useCharacter();
  const {
    goals,
    complete,
    reopen,
    edit,
    remove,
    refresh,
    isLoading: goalsLoading,
    error: goalsError,
  } = useGoals({ notify: false });
  const now = useLocalTime();
  const { data: devotions = [], refetch: refreshDevotions } = useQuery({
    queryKey: ["devotions"],
    queryFn: async () => {
      const user = await db.auth.me();
      return db.entities.Devotion.filter({ user_id: user.id });
    },
  });
  const refreshDashboard = () => Promise.all([refresh(), refreshDevotions()]);
  if (isLoading || goalsLoading)
    return (
      <div className="min-h-[60vh] grid place-items-center" role="status">
        <span className="loading-orbit" aria-label="Loading your day" />
      </div>
    );
  if (error || goalsError)
    return (
      <div className="empty-state">
        <Compass size={32} />
        <h1>Let’s reconnect.</h1>
        <p>Your journey couldn’t load. Try again when you’re online.</p>
        <button
          className="primary-link"
          onClick={() => {
            refetch();
            refreshDashboard();
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!character) return <CharacterSetup onSetup={createCharacter} />;

  const atmosphere = getDayAtmosphere(now);
  const groups = getDashboardGoals(goals, now);
  const streak = computeCurrentStreak(devotions, character);
  const firstName = character.name.trim().split(/\s+/)[0];

  return (
    <PullToRefresh onRefresh={refreshDashboard}>
      <div className="today-page">
        <div className="today-greeting">
          <h1>
            <span>{atmosphere.greeting},</span> <em>{firstName}.</em>
          </h1>
        </div>
        <div className="today-composition">
          {cover ? (
            <CoverDayOverview
              groups={groups}
              character={character}
              levelInfo={levelInfo}
              streak={streak}
              date={now}
            />
          ) : (
            <>
              <DayOverview atmosphere={atmosphere} groups={groups} date={now} />
              <JourneySnapshot character={character} levelInfo={levelInfo} streak={streak} />
            </>
          )}
          <GoalAgenda
            groups={groups}
            character={character}
            busy={complete.isPending || reopen.isPending || edit.isPending || remove.isPending}
            completingId={complete.isPending ? complete.variables?.id : null}
            reopeningId={reopen.isPending ? reopen.variables?.id : null}
            onComplete={(goal) => {
              if (!complete.isPending) return complete.mutateAsync(goal);
            }}
            onReopen={(goal) => {
              if (!reopen.isPending) return reopen.mutateAsync(goal);
            }}
            onEdit={(id, data) => edit.mutateAsync({ id, data })}
            onDelete={(goal) => {
              if (!remove.isPending) return remove.mutateAsync(goal);
              return false;
            }}
          />
        </div>
        <ActivityLog />
      </div>
    </PullToRefresh>
  );
}
