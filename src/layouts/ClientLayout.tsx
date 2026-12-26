import { Link } from "react-router-dom";
import { routePaths } from "@/routes/routePaths";
import type { PropsWithChildren } from "react";
import { Footer } from "@/components/common/Footer";
import { Navbar } from "@/components/common/Navbar";
import "@/styles/components.css";

export const ClientLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="page-shell page-shell--client" id="top">
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <div className="container workspace-back">
          <Link to={routePaths.clientHome}><span aria-hidden="true">←</span> Client home</Link>
        </div>
        {children}
      </main>
      <Footer />
    </div>
  );
};
