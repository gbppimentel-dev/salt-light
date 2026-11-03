import AppLayout from "@/components/layout/AppLayout";
import LoadingScreen from "@/components/layout/LoadingScreen";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/lib/AuthContext";
import { queryClientInstance } from "@/lib/query-client";
import LoginPage from "@/pages/LoginPage";
import { QueryClientProvider } from "@tanstack/react-query";
import { Component, Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

const Dashboard = lazy(() => import("@/pages/TodayPage"));
const Goals = lazy(() => import("@/pages/GoalsPage"));
const DevotionPage = lazy(() => import("@/pages/DevotionPage"));
const CharacterPage = lazy(() => import("@/pages/CharacterPage"));
const MailPage = lazy(() => import("@/pages/MailPage"));
const AchievementsPage = lazy(() => import("@/pages/AchievementsPage"));
const TaskArchive = lazy(() => import("@/pages/ArchivePage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const GuidePage = lazy(() => import("@/pages/GuidePage"));
const TechStackPage = lazy(() => import("@/pages/TechStackPage"));
const PageNotFound = lazy(() => import("@/pages/NotFoundPage"));

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="min-h-screen grid place-items-center p-6">
          <div className="max-w-sm text-center space-y-4">
            <h1 className="font-display text-3xl">Let’s find our way back.</h1>
            <p className="text-muted-foreground">
              Something interrupted this page. Reload to try again.
            </p>
            <button className="primary-link" onClick={() => window.location.reload()}>
              Reload Salt & Light
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClientInstance}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingScreen label="Loading page" />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  element={
                    <ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />
                  }
                >
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/goals" element={<Goals />} />
                    <Route path="/devotion" element={<DevotionPage />} />
                    <Route path="/character" element={<CharacterPage />} />
                    <Route path="/mail" element={<MailPage />} />
                    <Route path="/achievements" element={<AchievementsPage />} />
                    <Route path="/archive" element={<TaskArchive />} />
                    <Route
                      path="/feedback"
                      element={<Navigate to="/settings#feedback" replace />}
                    />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/guide" element={<GuidePage />} />
                    <Route path="/built-with" element={<TechStackPage />} />
                  </Route>
                </Route>
                <Route path="*" element={<PageNotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster richColors position="top-right" closeButton />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
