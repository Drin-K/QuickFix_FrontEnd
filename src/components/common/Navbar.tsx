import { NavLink, useNavigate } from "react-router-dom";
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
    <header className="navbar">
      <div className="container navbar__inner">
        <NavLink className="brand" to={homeRoute}>
          <span className="brand__mark" aria-hidden="true">
            <span className="brand__mark-core">Q</span>
            <span className="brand__mark-accent" />
          </span>
          <span>QuickFix</span>
        </NavLink>

        <nav className="navbar__nav" aria-label="Primary navigation">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "is-active" : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__actions">
          {authenticated ? (
            <>
              <div className="navbar__account" aria-label={`Signed in as ${displayName}`}>
                <span className="navbar__account-status" aria-hidden="true" />
                <strong className="navbar__account-name">{displayName}</strong>
              </div>
              <button className="button button--ghost" type="button" onClick={handleLogout}>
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
