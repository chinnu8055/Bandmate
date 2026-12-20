import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AudioLines, Bell, CalendarDays, Compass, LayoutDashboard, LogOut,
  Menu, Music2, Plus, Search, Settings2, Users, X,
} from "lucide-react";
import { useAuth } from "../auth/useAuth";

const musicianNav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/discover", label: "Discover musicians", icon: Compass },
  { to: "/openings", label: "Find a band", icon: Music2 },
  { to: "/collaborations", label: "Collaborations", icon: Users },
  { to: "/auditions", label: "Auditions", icon: CalendarDays },
];

const bandNav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/discover", label: "Find musicians", icon: Compass },
  { to: "/openings", label: "Band openings", icon: Music2 },
  { to: "/collaborations", label: "Collaborations", icon: Users },
  { to: "/auditions", label: "Auditions", icon: CalendarDays },
];

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const nav = user?.role === "band" ? bandNav : musicianNav;

  return (
    <div className="app-shell">
      {open && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <NavLink to="/dashboard" className="brand-lockup" onClick={() => setOpen(false)}>
          <span className="brand-mark"><AudioLines size={22} /></span>
          <span>bandmate<span className="brand-period">.</span></span>
        </NavLink>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`} onClick={() => setOpen(false)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Music2 size={17} /></span>
            <p>Great things happen when the right people play together.</p>
          </div>
          <button className="nav-link" onClick={() => { navigate("/profile"); setOpen(false); }}>
            <Settings2 size={18} /><span>Profile settings</span>
          </button>
          <button className="nav-link signout-link" onClick={() => logout()}>
            <LogOut size={18} /><span>Sign out</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar-context"><span className="status-dot" /> Music connects us</div>
          <div className="topbar-actions">
            <button className="icon-button top-search" aria-label="Go to discovery" onClick={() => navigate("/discover")}><Search size={18} /></button>
            <button className="icon-button" aria-label="View auditions" onClick={() => navigate("/auditions")}><Bell size={18} /></button>
            <button className="topbar-cta" onClick={() => navigate(user?.role === "band" ? "/openings?create=1" : "/openings")}>
              <Plus size={16} /><span>{user?.role === "band" ? "Post an opening" : "Explore openings"}</span>
            </button>
            <button className="user-chip" onClick={() => navigate("/profile")} aria-label="Open profile settings">
              <span className="avatar avatar-small">{user?.name?.slice(0, 1)?.toUpperCase() || "B"}</span>
              <span className="user-chip-name">{user?.name}</span>
            </button>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  );
}
