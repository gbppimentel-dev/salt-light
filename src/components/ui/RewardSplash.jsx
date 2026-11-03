import { QuestFeedback } from "./AdventureCelebrations";
export default function RewardSplash({ reward, title = "Quest Complete" }) {
  return (
    <div className="reward-splash">
      <QuestFeedback
        feedback={{
          kind: title.includes("Devotion") ? "devotion" : "completed",
          title,
          reward,
          settled: reward?.settled,
        }}
      />
    </div>
  );
}
