import { getDailyMessage } from "@/lib/daily-messages";
import useLocalDate from "@/hooks/useLocalDate";

export default function useDailyMessage() {
  const today = useLocalDate();

  return { today, message: getDailyMessage(today) };
}
