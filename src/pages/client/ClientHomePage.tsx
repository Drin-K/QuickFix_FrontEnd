import { Link } from "react-router-dom";
import { BookingOverview } from "@/components/common/BookingOverview";
import { ClientHomeLayout } from "@/layouts/ClientHomeLayout";
import { routePaths } from "@/routes/routePaths";
import { getAuthUser } from "@/utils/auth";

export const ClientHomePage = () => {
  const firstName = getAuthUser()?.fullName?.trim().split(" ")[0] || "there";
  return (
    <ClientHomeLayout>
      <div className="container desk">
        <header className="desk__header">
          <h1>
            Welcome back, <em>{firstName}.</em>
          </h1>
          <Link className="button" to={routePaths.services}>
            Book a service <span aria-hidden="true">→</span>
          </Link>
        </header>
        <div className="desk__columns">
          <BookingOverview role="client" />
          <aside className="desk__tools">
            <h2>Need help choosing?</h2>
            <p>Describe the problem and your budget to get service suggestions.</p>
            <Link className="button" to={routePaths.clientAiAssist}>
              Open AI Assist
            </Link>
            <Link to={routePaths.favorites}>Favorites</Link>
            <Link to={routePaths.profile}>My profile</Link>
          </aside>
        </div>
      </div>
    </ClientHomeLayout>
  );
};
