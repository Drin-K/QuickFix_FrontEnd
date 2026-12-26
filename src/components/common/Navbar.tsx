import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/useAuth";
import { routePaths } from "@/routes/routePaths";

const getDisplayName = (authUser: ReturnType<typeof useAuth>["user"]) => {
  const fullName = authUser?.fullName?.trim();

  if (fullName) {
    return fullName.split(/\s+/)[0];
  }

  if (authUser?.email) {
    return authUser.email.split("@")[0];
  }

  return "User";
};

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);
  const { authenticated, user: authUser, logout } = useAuth();
  const isClient = authUser?.role === "client";
  const isProvider = authUser?.role === "provider";
  const isAdmin = authUser?.role === "admin" || authUser?.role === "platform_admin";
  const displayName = getDisplayName(authUser);
  const homeRoute =
    authUser?.role === "client"
      ? routePaths.clientHome
      : authUser?.role === "provider"
        ? routePaths.providerHome
        : isAdmin
          ? routePaths.adminDashboard
          : routePaths.home;

  const navigationItems = isProvider
    ? [
        { label: "Home", to: homeRoute },
        { label: "Marketplace", to: routePaths.services },
        ...(authenticated
          ? [{ label: "My Services", to: routePaths.providerServices }]
          : []),
        ...(authenticated
          ? [{ label: "Bookings", to: routePaths.providerBookings }]
          : []),
        ...(authenticated
          ? [{ label: "Availability", to: routePaths.providerAvailability }]
          : []),
        ...(authenticated ? [{ label: "Profile", to: routePaths.profile }] : []),
      ]
    : isAdmin
      ? [
          { label: "Dashboard", to: routePaths.adminDashboard },
          { label: "Providers", to: routePaths.adminProviders },
          { label: "Services", to: routePaths.adminServices },
          { label: "Clients", to: routePaths.adminClients },
          ...(authenticated ? [{ label: "Profile", to: routePaths.profile }] : []),
        ]
      : [
          { label: "Home", to: homeRoute },
          { label: "Marketplace", to: routePaths.services },
          ...(authenticated ? [{ label: "Profile", to: routePaths.profile }] : []),
          ...(isClient ? [{ label: "AI Assist", to: routePaths.clientAiAssist }] : []),
          ...(isClient ? [{ label: "My Bookings", to: routePaths.myBookings }] : []),
          ...(isClient ? [{ label: "Favorites", to: routePaths.favorites }] : []),
          ...(!isClient && !isProvider && !isAdmin && authenticated
            ? [{ label: "Dashboard", to: routePaths.dashboard }]
            : []),
        ];

  const handleLogout = () => {
    logout();
    navigate(routePaths.home);
  };

  return (
    <header
      className={`navbar${location.pathname === routePaths.home ? " navbar--night" : ""}${menuOpen ? " navbar--open" : ""}`}
    >
      <div className="container navbar__inner">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <NavLink className="brand" to={homeRoute}>
          <span className="brand__mark" aria-hidden="true">
            <span className="brand__mark-core">Q</span>
          </span>
          <span>QuickFix</span>
        </NavLink>

        <button
          ref={menuToggle}
          className="navbar__toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{menuOpen ? "Close" : "Menu"}</span>
          <span className="navbar__toggle-lines" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <nav
          id="primary-navigation"
          className="navbar__nav"
          aria-label="Primary navigation"
        >
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === homeRoute}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? "is-active" : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
          {!authenticated && location.pathname === routePaths.home && (
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
          )}
        </nav>

        <div className="navbar__actions">
          {authenticated ? (
            <>
              <div className="navbar__account" title={`Signed in as ${displayName}`}>
                <span className="navbar__account-status" aria-hidden="true" />
                <strong className="navbar__account-name">{displayName}</strong>
              </div>
              <button
                className="button button--ghost"
                type="button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink className="button button--ghost" to={routePaths.register}>
                Sign up
              </NavLink>
              <NavLink className="button" to={routePaths.login}>
                Log in
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
