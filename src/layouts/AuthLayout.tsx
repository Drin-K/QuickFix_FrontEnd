import type { PropsWithChildren } from "react";
import { NavLink } from "react-router-dom";
import "@/styles/components.css";

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="page-shell" id="top">
      <header className="navbar">
        <div className="container navbar__inner">
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <NavLink className="brand" to="/">
            <span className="brand__mark" aria-hidden="true">
              <span className="brand__mark-core">Q</span>
            </span>
            <span>QuickFix</span>
          </NavLink>
          <NavLink className="auth-back-link" to="/services">
            Browse services <span aria-hidden="true">↗</span>
          </NavLink>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
};
