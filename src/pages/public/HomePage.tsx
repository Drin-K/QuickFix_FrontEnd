import { useAuth } from "@/contexts/useAuth";
import { Link } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import { routePaths } from "@/routes/routePaths";
import { homeService } from "@/services/service.service";
import "./homepage.css";

const trades = homeService.getServiceCategories().map(({ id, title }) => ({
  id,
  title,
  to: `${routePaths.services}?q=${encodeURIComponent(title)}`,
}));

const tradeDetails: Record<string, { icon: string; examples: string }> = {
  electrical: {
    icon: "M14 2 4 14h7l-1 8 10-12h-7z",
    examples: "Lighting, wiring & sockets",
  },
  plumbing: {
    icon: "M12 2C10 6 4.5 11 4.5 15a7.5 7.5 0 0 0 15 0C19.5 11 14 6 12 2ZM8 15a4 4 0 0 0 4 4",
    examples: "Taps, pipes & leaks",
  },
  "home-care": {
    icon: "M2 11 12 2l10 9m-17-2v12h14V9M9 21v-7h6v7",
    examples: "Painting, assembly & upkeep",
  },
};

const steps = [
  [
    "Compare services",
    "Check the work offered, starting price and provider profile before you choose.",
  ],
  [
    "Request a time",
    "Sign in as a client, choose a date and add details about the repair.",
  ],
  [
    "Follow your booking",
    "Check the status in My Bookings, message your provider and leave a review after the job.",
  ],
];

export const HomePage = () => {
  const { authenticated, user } = useAuth();
  return (
    <PublicLayout>
      <section className="house" aria-labelledby="house-title">
        <div className="container">
          <div className="house__stage">
            <div className="house__copy">
              <h1 id="house-title">
                Home repairs,
                <br />
                <em>room by room.</em>
              </h1>
              <p>
                Find local professionals, compare prices and request a booking. Pick a
                spot in the house to get started.
              </p>
              <div className="house__actions">
                <Link className="button" to={routePaths.services}>
                  Browse services <span aria-hidden="true">→</span>
                </Link>
                {!authenticated ? (
                  <Link to={routePaths.login}>Sign in to book</Link>
                ) : (
                  <Link
                    to={
                      user?.role === "client" ? routePaths.myBookings : routePaths.profile
                    }
                  >
                    {user?.role === "client" ? "My bookings" : "My profile"}
                  </Link>
                )}
              </div>
            </div>
            <nav className="house__model" aria-label="Explore services by room">
              <img
                src="/images/house.webp"
                srcSet="/images/house-small.webp 720w, /images/house.webp 1200w"
                sizes="(max-width: 760px) 95vw, (max-width: 1280px) 50vw, 620px"
                width="1200"
                height="1200"
                alt="Cutaway of a home with a bedroom, kitchen and living room"
              />
              {trades.map(({ id, title, to }) => (
                <Link className={`house__pin house__pin--${id}`} to={to} key={id}>
                  <span aria-hidden="true">+</span>
                  <strong>{title}</strong>
                </Link>
              ))}
            </nav>
          </div>
          <nav id="services" className="house__index" aria-label="Browse by trade">
            {trades.map(({ id, title, to }) => (
              <Link key={id} to={to}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="30"
                  height="30"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                >
                  <path d={tradeDetails[id]?.icon} />
                </svg>
                <span>
                  {title}
                  <small>{tradeDetails[id]?.examples}</small>
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <section className="container process" id="how-it-works">
        <div>
          <h2>How it works</h2>
          <ol>
            {steps.map(([title, body]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
          <Link className="button" to={routePaths.services}>
            Find a service <span aria-hidden="true">→</span>
          </Link>
        </div>
        <img
          src="/images/electrical.jpg"
          loading="lazy"
          alt="An electrician working on a wall socket"
        />
      </section>
      <section className="answers">
        <div className="container">
          <div className="answers__intro">
            <h2>Before you book</h2>
            {!authenticated && (
              <Link className="button" to={routePaths.register}>
                Create an account <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
          <div>
            <details>
              <summary>Do I need an account to browse?</summary>
              <p>
                You can compare services and view provider profiles without an account.
                Sign in as a client to book, message providers or save favorites.
              </p>
            </details>
            <details>
              <summary>What if I’m unsure which service I need?</summary>
              <p>
                Sign in as a client and open AI Assist. Describe what’s wrong and add a
                budget if you have one. Review the suggestions before requesting a
                booking.
              </p>
            </details>
            <details>
              <summary>How do I know my booking is confirmed?</summary>
              <p>
                Open My Bookings and check the status. A pending request still needs the
                provider’s confirmation.
              </p>
            </details>
            <details>
              <summary>Can I offer services on QuickFix?</summary>
              <p>
                Register as a provider, complete your profile and use My Services to
                manage your listings.
              </p>
            </details>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
