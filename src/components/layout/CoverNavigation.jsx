import { ArrowUpRight, HelpCircle, Menu, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { format } from "date-fns";
import Brand from "./Brand";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function CoverNavigation({
  navigation,
  morePages,
  pending,
  today,
  dark,
  onThemeChange,
  onGuide,
  guideOpen,
  profileName,
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null),
    panel = useRef(null),
    returnToTrigger = useRef(true),
    guideRequested = useRef(false),
    previousGuide = useRef(guideOpen);
  const location = useLocation();
  const pages = [...navigation.slice(3), ...morePages];
  const menuActive = pages.some((item) => item.path === location.pathname);

  useEffect(() => {
    if (previousGuide.current && !guideOpen && guideRequested.current) {
      trigger.current?.focus({ preventScroll: true });
      guideRequested.current = false;
    }
    previousGuide.current = guideOpen;
  }, [guideOpen]);

  return (
    <header className="workspace-header cover-header">
      <div className="cover-brand-row">
        <Brand />
        <time dateTime={format(today, "yyyy-MM-dd")}>{format(today, "EEE, MMM d")}</time>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <nav className="cover-navigation" aria-label="Cover screen navigation">
          {navigation.slice(0, 3).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) => `cover-nav-item${isActive ? " active" : ""}`}
            >
              <item.icon size={17} aria-hidden="true" />
              <span>{item.path === "/goals" ? "Goals" : item.label}</span>
            </NavLink>
          ))}
          <DialogTrigger asChild>
            <button
              ref={trigger}
              type="button"
              className={`cover-nav-item${open || menuActive ? " active" : ""}`}
              onClick={() => {
                returnToTrigger.current = true;
              }}
            >
              <Menu size={17} aria-hidden="true" />
              <span>Menu</span>
              {pending > 0 && <i className="cover-menu-dot" aria-label="Pending invitations" />}
            </button>
          </DialogTrigger>
        </nav>
        <DialogContent
          ref={panel}
          className="cover-navigation-dialog"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            panel.current?.querySelector("a[href]")?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (guideRequested.current) return;
            const target = returnToTrigger.current
              ? trigger.current
              : document.getElementById("main-content");
            target?.focus({ preventScroll: true });
          }}
        >
          <DialogHeader className="cover-menu-heading">
            <DialogTitle>Your Menu</DialogTitle>
            <DialogDescription>Your journey, collections, and preferences.</DialogDescription>
          </DialogHeader>
          <nav className="cover-menu-pages" aria-label="All other pages">
            {pages.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={location.pathname === item.path ? "page" : undefined}
                onClick={() => {
                  returnToTrigger.current = false;
                  setOpen(false);
                }}
              >
                <item.icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
                {item.path === "/mail" && pending > 0 ? (
                  <b aria-label={`${pending} pending invitations`}>{pending}</b>
                ) : (
                  <ArrowUpRight size={12} aria-hidden="true" />
                )}
              </Link>
            ))}
          </nav>
          <div className="cover-menu-tools">
            <button type="button" role="switch" aria-checked={dark} onClick={onThemeChange}>
              {dark ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
              <span>Dark Mode</span>
              <small>{dark ? "On" : "Off"}</small>
            </button>
            <button
              type="button"
              onClick={() => {
                guideRequested.current = true;
                returnToTrigger.current = false;
                setOpen(false);
                onGuide();
              }}
            >
              <HelpCircle size={17} aria-hidden="true" />
              <span>App Guide</span>
            </button>
          </div>
          <p className="cover-menu-account">Signed in as {profileName}</p>
        </DialogContent>
      </Dialog>
    </header>
  );
}
