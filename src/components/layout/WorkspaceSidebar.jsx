import Brand from "@/components/layout/Brand";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, HelpCircle, Settings2 } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import "@/styles/sidebar.css";

export default function WorkspaceSidebar({ navigation, morePages, pending, onGuide }) {
  const reducedMotion = useReducedMotion();
  function itemLink(item) {
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end
        className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
        data-route={item.path}
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                className="sidebar-active-surface"
                layoutId="sidebar-current-page"
                transition={
                  reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 410, damping: 36 }
                }
                aria-hidden="true"
              />
            )}
            <span className="nav-icon" aria-hidden="true">
              <item.icon size={19} strokeWidth={1.65} />
            </span>
            <span className="nav-link-label">{item.label}</span>
            {item.path === "/mail" && pending > 0 ? (
              <b className="nav-count" aria-label={`${pending} pending invitations`}>
                {pending}
              </b>
            ) : (
              <ArrowUpRight className="nav-link-arrow" size={13} aria-hidden="true" />
            )}
          </>
        )}
      </NavLink>
    );
  }
  return (
    <aside className="app-sidebar" aria-label="Workspace navigation">
      <svg
        className="sidebar-backdrop-lines"
        viewBox="0 0 240 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-140 900C70 570 290 790 350 420M-160 900C50 550 270 770 330 400M-180 900C30 530 250 750 310 380"
          stroke="currentColor"
        />
      </svg>
      <div className="sidebar-brand">
        <Brand light rays />
        <span className="sidebar-brand-rule" aria-hidden="true" />
      </div>
      <LayoutGroup id="workspace-sidebar">
        <div className="sidebar-navigation-body">
          <div className="sidebar-label">
            <span>Daily Rhythm</span>
            <i aria-hidden="true" />
          </div>
          <nav aria-label="Main navigation" className="sidebar-navigation">
            {navigation.map(itemLink)}
          </nav>
          <div className="sidebar-label sidebar-label-secondary">
            <span>Collection</span>
            <i aria-hidden="true" />
          </div>
          <nav aria-label="More pages" className="sidebar-navigation">
            {morePages.slice(0, 2).map(itemLink)}
          </nav>
        </div>
      </LayoutGroup>
      <div className="sidebar-verse">
        <p>Let your light shine.</p>
        <span>Matthew 5:16</span>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-support">
          <button type="button" onClick={onGuide}>
            <HelpCircle size={16} /> App Guide
          </button>
          <Link to="/settings">
            <Settings2 size={16} /> Settings
          </Link>
        </div>
        <Link className="sidebar-about" to="/built-with">
          <span>Salt & Light</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </aside>
  );
}
