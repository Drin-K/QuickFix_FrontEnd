import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/useAuth";
import { routePaths } from "@/routes/routePaths";
import { getMyBookings, getProviderBookings } from "@/services/booking.service";
import type { BookingApiItem } from "@/types/booking.types";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const BookingOverview = ({ role }: { role: "client" | "provider" }) => {
  const { authenticated, user } = useAuth();
  const allowed = authenticated && user?.role === role;
  const provider = role === "provider";
  const [attempt, setAttempt] = useState(0);
  const [bookings, setBookings] = useState<BookingApiItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setFailed(false);
    setBookings(null);
    const load = provider ? getProviderBookings : getMyBookings;
    load()
      .then((items) => {
        if (active) {
          const recent = [...items].sort(
            (a, b) =>
              Date.parse(b.createdAt || b.bookingDate) -
              Date.parse(a.createdAt || a.bookingDate),
          );
          setBookings(recent.slice(0, 4));
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [allowed, provider, attempt, user?.id, user?.tenantId]);

  return (
    <section className="booking-overview">
      <div className="booking-overview__head">
        <h2>Recent bookings</h2>
        <Link to={provider ? routePaths.providerBookings : routePaths.myBookings}>
          View all <span aria-hidden="true">→</span>
        </Link>
      </div>
      {!allowed ? (
        <Link to={routePaths.login}>Sign in to see bookings</Link>
      ) : failed ? (
        <div role="alert">
          Couldn’t load your bookings.{" "}
          <button
            type="button"
            className="button button--ghost"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Try again
          </button>
        </div>
      ) : !bookings ? (
        <p className="booking-overview__loading" role="status">
          Loading bookings…
        </p>
      ) : !bookings.length ? (
        <p>
          {provider
            ? "New requests will appear here when a client books one of your services."
            : "Your first request will appear here. Browse services or describe the problem to AI Assist."}
        </p>
      ) : (
        <ul>
          {bookings.map((booking) => (
            <li key={booking.id}>
              <div>
                <strong>{booking.service?.title || "Service booking"}</strong>
                <span>
                  {provider ? booking.client?.fullName : booking.provider?.displayName}
                </span>
              </div>
              <time dateTime={booking.bookingDate}>
                {Number.isFinite(Date.parse(booking.bookingDate))
                  ? dateFormat.format(new Date(booking.bookingDate))
                  : "Date unavailable"}
              </time>
              <span
                className="booking-overview__status"
                data-status={booking.status?.name?.toLowerCase()}
              >
                {booking.status?.name || "Unknown"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
