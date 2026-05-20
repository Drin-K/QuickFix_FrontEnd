import type { PropsWithChildren } from "react";
import { NavLink } from "react-router-dom";
import "@/styles/components.css";

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="page-shell" id="top">
      <header className="navbar">
        <div className="container navbar__inner">
          <NavLink className="brand" to="/">
            <span className="brand__mark" aria-hidden="true">
              <span className="brand__mark-core">Q</span>
              <span className="brand__mark-accent" />
            </span>
            <span>QuickFix</span>
          </NavLink>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
};
