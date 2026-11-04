import "@/styles/atelier.css";
import "@/styles/adventure.css";
import "@/styles/playground.css";
import "@/styles/cover-shell.css";
import "@/styles/cover-pages.css";
import AdventureCelebrations from "@/components/ui/AdventureCelebrations";
import TutorialModal from "./TutorialModal";
import Brand from "@/components/layout/Brand";
import AccountMenu from "@/components/layout/AccountMenu";
import ThemeSwitch from "@/components/layout/ThemeSwitch";
import WeekRhythm from "@/components/layout/WeekRhythm";
import WorkspaceBackdrop from "@/components/layout/WorkspaceBackdrop";
import WorkspaceSidebar from "@/components/layout/WorkspaceSidebar";
import CoverNavigation from "@/components/layout/CoverNavigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useCharacter } from "@/hooks/useCharacter";
import useLocalDate from "@/hooks/useLocalDate";
import useCoverScreen from "@/hooks/useCoverScreen";
import { format } from "date-fns";
import { useAuth } from "@/lib/AuthContext";
import { isDemo } from "@/lib/demo";
import { communityAPI } from "@/api/community";
import { useQuery } from "@tanstack/react-query";
import { toggleTheme } from "@/lib/theme";
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  Compass,
  HelpCircle,
  Mail,
  Settings2,
  MoreHorizontal,
  Sun,
  Target,
  Trophy,
} from "lucide-react";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { toast } from "sonner";

const navigation = [
  { path: "/", icon: Sun, label: "Today" },
  { path: "/goals", icon: Target, label: "My Goals" },
  { path: "/devotion", icon: BookOpen, label: "Devotion" },
  { path: "/character", icon: Compass, label: "My Journey" },
  { path: "/mail", icon: Mail, label: "Community" },
];

const morePages = [
  { path: "/achievements", icon: Trophy, label: "Milestones" },
  { path: "/archive", icon: Archive, label: "Completed Goals" },
  { path: "/settings", icon: Settings2, label: "Settings" },
  { path: "/built-with", icon: ArrowUpRight, label: "About Salt & Light" },
];

export default function AppLayout() {
  useCharacter({ syncAchievements: true });
  const { user, signOut } = useAuth();
  const location = useLocation();
  const dark = useDarkMode();
  const today = useLocalDate();
  const cover = useCoverScreen();
  const [guide, setGuide] = useState(false);
  const [more, setMore] = useState(false);
  const main = useRef(null);
  const previousPath = useRef(location.pathname);
  const moreTrigger = useRef(null);
  const morePanel = useRef(null);
  const restoreMoreFocus = useRef(true);
  const moreFocusFrame = useRef(null);
  const { data: connections = [] } = useQuery({
    queryKey: ["friendships", user?.id],
    enabled: Boolean(user),
    queryFn: () => communityAPI.list(user.id),
    refetchInterval: 60000,
  });
  const pending = connections.filter(
    (row) => row.status === "pending" && row.addressee_id === user?.id,
  ).length;
  const current = navigation.find((item) => item.path === location.pathname);
  const moreActive = morePages.some((item) => item.path === location.pathname);
  const profileName = (
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Profile"
  ).split(" ")[0];

  useEffect(() => {
    return () => cancelAnimationFrame(moreFocusFrame.current);
  }, []);

  useLayoutEffect(() => {
    const shell = document.querySelector(".app-shell"),
      header = document.querySelector(".workspace-header");
    const measure = () => {
      const height = `${header?.getBoundingClientRect().height || 94}px`;
      shell?.style.setProperty("--workspace-header-height", height);
      if (cover) {
        shell?.style.setProperty("--cover-chrome-height", height);
        document.documentElement.style.setProperty("--cover-chrome-height", height);
      } else {
        shell?.style.removeProperty("--cover-chrome-height");
        document.documentElement.style.removeProperty("--cover-chrome-height");
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (header) observer.observe(header);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--cover-chrome-height");
    };
  }, [cover]);

  useEffect(() => {
    document.title = `${current?.label || { "/archive": "Completed Goals", "/achievements": "Milestones", "/feedback": "Feedback", "/settings": "Settings", "/guide": "App Guide", "/built-with": "About" }[location.pathname] || "Salt & Light"} · Salt & Light`;
    window.scrollTo(0, 0);
    if (previousPath.current !== location.pathname) main.current?.focus({ preventScroll: true });
    previousPath.current = location.pathname;
  }, [location.pathname, current?.label]);

  useEffect(() => {
    if (!location.hash || location.pathname === "/settings") return;
    let frame, timer;
    const id = decodeURIComponent(location.hash.slice(1));
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(move);
    });
    function move() {
      const target = document.getElementById(id);
      if (!target) return;
      observer.disconnect();
      clearTimeout(timer);
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
    }
    observer.observe(document.getElementById("main-content"), { childList: true, subtree: true });
    frame = requestAnimationFrame(move);
    timer = setTimeout(() => observer.disconnect(), 4000);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [location.pathname, location.hash]);

  const nav = (item, mobile = false) => (
    <NavLink
      key={item.path}
      to={item.path}
      end
      className={({ isActive }) =>
        `${mobile ? "mobile-link" : "nav-link"} ${isActive ? "active" : ""}`
      }
    >
      <span className="nav-icon" aria-hidden="true">
        <item.icon size={19} strokeWidth={1.65} />
      </span>
      <span>
        {mobile
          ? { "My Goals": "Goals", "My Journey": "Journey" }[item.label] || item.label
          : item.label}
      </span>
      {item.path === "/mail" && pending > 0 && (
        <b className="nav-count" aria-label={`${pending} pending invitations`}>
          {pending}
        </b>
      )}
    </NavLink>
  );

  return (
    <div className={`app-shell${cover ? " cover-screen" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {!cover && (
        <WorkspaceSidebar
          navigation={navigation}
          morePages={morePages}
          pending={pending}
          onGuide={() => setGuide(true)}
        />
      )}
      <div className="app-workspace">
        {!cover && <WorkspaceBackdrop />}
        {cover ? (
          <CoverNavigation
            navigation={navigation}
            morePages={morePages}
            pending={pending}
            today={today}
            dark={dark}
            onThemeChange={() => toggleTheme()}
            onGuide={() => setGuide(true)}
            guideOpen={guide}
            profileName={profileName}
          />
        ) : (
          <header className="workspace-header">
            <WeekRhythm />
            <div className="mobile-brand">
              <Brand />
              <time className="mobile-header-date" dateTime={format(today, "yyyy-MM-dd")}>
                {format(today, "EEE, MMM d")}
              </time>
            </div>
            <div className="header-actions">
              {isDemo() && <span className="preview-badge">Preview Journey</span>}
              <ThemeSwitch dark={dark} onChange={() => toggleTheme()} />
              <AccountMenu name={profileName} onSignOut={signOut} preview={isDemo()} />
            </div>
          </header>
        )}
        {isDemo() && !cover && (
          <div className="preview-notice">
            A little space to explore. Changes stay in this browser.{" "}
            <button onClick={() => signOut().catch((error) => toast.error(error.message))}>
              Exit Preview <ArrowUpRight size={12} />
            </button>
          </div>
        )}
        {!cover && (
          <nav className="mobile-navigation" aria-label="Mobile navigation">
            {navigation.map((item) => nav(item, true))}
            <button
              ref={moreTrigger}
              type="button"
              className={`mobile-link ${more || moreActive ? "active" : ""}`}
              onClick={() => {
                restoreMoreFocus.current = true;
                setMore(true);
              }}
              aria-label="More navigation"
              aria-haspopup="dialog"
              aria-expanded={more}
              aria-controls={more ? "more-navigation-dialog" : undefined}
            >
              <span className="nav-icon" aria-hidden="true">
                <MoreHorizontal size={19} />
              </span>
              <span>More</span>
            </button>
          </nav>
        )}
        <main
          ref={main}
          id="main-content"
          className="app-content"
          tabIndex={-1}
          key={location.pathname}
        >
          <Suspense
            fallback={
              <div className="route-placeholder" role="status">
                <span className="sr-only">Loading page</span>
                <i />
                <i />
                <div>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        <footer className="app-footer">
          <div className="app-footer-verse">
            <p>
              “So whether you eat or drink or whatever you do,{" "}
              <em>do it all for the glory of God.</em>”
            </p>
            <cite>1 Corinthians 10:31</cite>
          </div>
          <div className="app-footer-meta">
            <span>© {new Date().getFullYear()} LifeCity Church of Christ · Salt & Light</span>
            <Link to="/settings#feedback">
              Feedback <ArrowUpRight size={12} />
            </Link>
          </div>
        </footer>
      </div>
      <AdventureCelebrations />
      <TutorialModal open={guide} onOpenChange={setGuide} />
      <Dialog open={more && !cover} onOpenChange={setMore}>
        <DialogContent
          ref={morePanel}
          id="more-navigation-dialog"
          className="navigation-dialog"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            cancelAnimationFrame(moreFocusFrame.current);
            morePanel.current?.querySelector(".more-navigation a[href]")?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (guide) return;
            const path = location.pathname;
            const returnToTrigger = restoreMoreFocus.current;
            cancelAnimationFrame(moreFocusFrame.current);
            moreFocusFrame.current = requestAnimationFrame(() => {
              if (
                window.location.pathname !== path ||
                document.querySelector('[role="dialog"][data-state="open"]')
              )
                return;
              const target = returnToTrigger ? moreTrigger.current : main.current;
              target?.focus({ preventScroll: true });
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
            <DialogDescription>Your collections, settings, and help.</DialogDescription>
          </DialogHeader>
          <nav aria-label="Additional navigation" className="more-navigation">
            {morePages.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={location.pathname === item.path ? "page" : undefined}
                onClick={() => {
                  restoreMoreFocus.current = false;
                  setMore(false);
                }}
              >
                <item.icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            ))}
            <button
              type="button"
              className="more-navigation-guide"
              onClick={() => {
                restoreMoreFocus.current = false;
                setMore(false);
                setGuide(true);
              }}
            >
              <HelpCircle size={18} />
              <span>App Guide</span>
              <ArrowUpRight size={14} />
            </button>
          </nav>
        </DialogContent>
      </Dialog>
    </div>
  );
}
