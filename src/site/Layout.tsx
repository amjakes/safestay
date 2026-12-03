import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Icon, Logo } from "./icons";
import { useSite } from "./SiteContext";

const STAFF = ["admin", "manager", "receptionist", "security", "resident"];

export function accountHome(role?: string) {
  return role && STAFF.includes(role) ? "/admin/dashboard" : "/dashboard";
}

/** Set these to the group's real accounts before launch. */
export const SOCIAL = {
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/",
};

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname]);

  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/find", label: "Find Accommodation" },
    { to: "/map", label: "Map" },
    { to: "/about", label: "About & Contact" },
  ];

  return (
    <header className="ss-header">
      <div className="ss-header-inner">
        <Link className="ss-brand" to="/" aria-label="SafeStay home"><Logo /><span>Safe<b>Stay</b></span></Link>
        <nav className={`ss-nav ${open ? "is-open" : ""}`} aria-label="Main">
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? "active" : "")}>{link.label}</NavLink>)}
          {!user && <div className="ss-nav-auth"><Link to="/login" className="ss-btn ss-btn-ghost">Log in</Link><Link to="/register" className="ss-btn ss-btn-primary">Sign up</Link></div>}
        </nav>
        <div className="ss-header-actions">
          {user ? (
            <div className="ss-account">
              <button className="ss-account-button" onClick={() => setMenu((value) => !value)} aria-expanded={menu} aria-haspopup="menu">
                <span className="ss-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="ss-account-name">{user.name.split(" ")[0]}</span>
              </button>
              {menu && (
                <div className="ss-menu" role="menu">
                  <div className="ss-menu-head"><b>{user.name}</b><small>{user.role.name}</small></div>
                  <Link role="menuitem" to={accountHome(user.role.slug)}><Icon.Grid size={16} />Dashboard</Link>
                  {user.role.slug === "student" && <Link role="menuitem" to="/dashboard?tab=saved"><Icon.Heart size={16} />Saved places</Link>}
                  <button role="menuitem" onClick={() => { void logout().then(() => navigate("/")); }}><Icon.Logout size={16} />Log out</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="ss-btn ss-btn-ghost ss-hide-sm">Log in</Link>
              <Link to="/register" className="ss-btn ss-btn-primary ss-hide-sm">Sign up</Link>
            </>
          )}
          <button className="ss-burger" onClick={() => setOpen((value) => !value)} aria-label="Menu" aria-expanded={open}>{open ? <Icon.Close /> : <Icon.Menu />}</button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ss-footer">
      <div className="ss-footer-inner">
        <div className="ss-footer-brand">
          <Link className="ss-brand ss-brand-light" to="/"><Logo /><span>Safe<b>Stay</b></span></Link>
          <p>Find your space. Make yourself at home.</p>
          <div className="ss-social">
            <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon.Instagram /></a>
            <a href={SOCIAL.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><Icon.TikTok /></a>
          </div>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/find">Find accommodation</Link>
          <Link to="/map">Map</Link>
          <Link to="/about">About SafeStay</Link>
        </div>
        <div>
          <h4>Accounts</h4>
          <Link to="/register">Student sign up</Link>
          <Link to="/register?role=landlord">List your property</Link>
          <Link to="/admin/login">Staff sign in</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <Link to="/about#contact">Send a message</Link>
          <span>Daystar University</span>
          <span>Athi River, Kenya</span>
        </div>
      </div>
      <div className="ss-footer-base">© {new Date().getFullYear()} SafeStay · Group 5 · Daystar University</div>
    </footer>
  );
}

function TabBar() {
  const { user } = useAuth();
  const tabs = [
    { to: "/", label: "Home", icon: Icon.Home, end: true },
    { to: "/find", label: "Search", icon: Icon.Search },
    { to: "/map", label: "Map", icon: Icon.Map },
    { to: user ? accountHome(user.role.slug) : "/login", label: user ? "Account" : "Log in", icon: Icon.User },
  ];
  return (
    <nav className="ss-tabbar" aria-label="Quick">
      {tabs.map(({ to, label, icon: TabIcon, end }) => <NavLink key={label} to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}><TabIcon size={20} /><span>{label}</span></NavLink>)}
    </nav>
  );
}

export function SiteLayout() {
  const { toast } = useSite();
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <div className="ss-shell">
      <Header />
      <Outlet />
      <Footer />
      <TabBar />
      {toast && <div className="ss-toast" role="status">{toast}</div>}
    </div>
  );
}
