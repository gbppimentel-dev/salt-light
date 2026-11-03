import { useNavigate } from "react-router-dom";
import TutorialModal from "@/components/layout/TutorialModal";
export default function GuidePage() {
  const navigate = useNavigate();
  return <TutorialModal open onOpenChange={(open) => !open && navigate("/")} />;
}
