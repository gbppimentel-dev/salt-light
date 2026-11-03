import { useAuth } from "@/lib/AuthContext";
import LoadingScreen from "@/components/layout/LoadingScreen";
import { Outlet } from "react-router-dom";

export default function ProtectedRoute({ unauthenticatedElement }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen label="Loading your journey" />;
  return user ? <Outlet /> : unauthenticatedElement;
}
