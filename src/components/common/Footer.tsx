import { useAuth } from "@/contexts/useAuth";
import { Link, useLocation } from "react-router-dom";
import { routePaths } from "@/routes/routePaths";

export const Footer = () => {
  const { authenticated } = useAuth();
  const { pathname } = useLocation();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p className="footer__brand">
          <span className="brand__mark" aria-hidden="true">
            <span className="brand__mark-core">Q</span>
          </span>
          <span>QuickFix</span>
        </p>
        <span>Home repairs. Local professionals.</span>
        <nav className="footer__links" aria-label="Footer navigation">
          <Link to={routePaths.services}>Marketplace</Link>
          {authenticated ? (
            <Link to={routePaths.profile}>My profile</Link>
          ) : (
            <Link to={routePaths.register}>Join QuickFix</Link>
          )}
        </nav>
      </div>
      {pathname === routePaths.home && (
        <div className="container footer__credits">
          Service photography from{" "}
          <a href="https://unsplash.com" target="_blank" rel="noreferrer">
            Unsplash
          </a>
          .
        </div>
      )}
    </footer>
  );
};
