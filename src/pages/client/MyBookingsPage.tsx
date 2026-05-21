import { ClientLayout } from "@/layouts/ClientLayout";
import { ApiError } from "@/api/api";
import { ReviewForm } from "@/components/bookings/ReviewForm";
import { routePaths } from "@/routes/routePaths";
import { getMyBookings } from "@/services/booking.service";
import type { BookingApiItem, BookingStatus, ReviewApiItem } from "@/types/booking.types";
import { clearAuthSession } from "@/utils/auth";
import { formatDateTime } from "@/utils/format";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const clientBookingsFallbackError =
  "We could not load your bookings right now. Please try again in a moment.";

const statusLabels: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
};

const normalizeStatus = (statusName: string | undefined): BookingStatus => {
  const normalizedStatus = statusName?.trim().toLowerCase();

  if (normalizedStatus === "confirmed" || normalizedStatus === "completed") {
    return normalizedStatus;
  }

  return "pending";
};

const getBookingTimestamp = (bookingDate: string): number => {
  const timestamp = new Date(bookingDate).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
};

const formatBookingPrice = (price: BookingApiItem["totalPrice"]): string | null => {
  if (price === null || price === undefined || price === "") {
    return null;
  }

  const numericPrice = Number(price);

  if (Number.isFinite(numericPrice)) {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 2,
    }).format(numericPrice);
  }

  return String(price);
};

export const MyBookingsPage = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingApiItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reviewSuccessMessages, setReviewSuccessMessages] = useState<
    Record<number, string>
  >({});

  const sortedBookings = useMemo(() => {
    return [...bookings].sort(
      (a, b) => getBookingTimestamp(b.bookingDate) - getBookingTimestamp(a.bookingDate),
    );
  }, [bookings]);

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      setErrorMessage("");
      const response = await getMyBookings();
      setBookings(response);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthSession();
        navigate(routePaths.login);
        return;
      }

      setErrorMessage(
        error instanceof ApiError ? error.message : clientBookingsFallbackError,
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReviewCreated = (bookingId: number, review: ReviewApiItem) => {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              review: {
                id: review.id,
                rating: review.rating,
                comment: review.comment,
                createdAt: review.createdAt,
              },
            }
          : booking,
      ),
    );
    setReviewSuccessMessages((current) => ({
      ...current,
      [bookingId]: review.provider?.averageRating
        ? `Review submitted successfully. Provider average rating is now ${review.provider.averageRating}.`
        : "Review submitted successfully.",
    }));
  };

  return (
    <ClientLayout>
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">My bookings</span>
            <h1 className="page-placeholder__title">Your bookings</h1>
            <p>Review the bookings created from your account in one place.</p>
          </div>

          {isLoading ? (
            <div className="client-bookings-state" role="status">
              <strong>Loading your bookings</strong>
              <p>We are checking the latest booking activity for your account.</p>
            </div>
          ) : null}
          {!isLoading && errorMessage ? (
            <div
              className="client-bookings-state client-bookings-state--error"
              role="alert"
            >
              <strong>Bookings could not be loaded</strong>
              <p>{errorMessage}</p>
              <button
                className="button button--ghost"
                type="button"
                onClick={loadBookings}
              >
                Try again
              </button>
            </div>
          ) : null}
          {!isLoading && !errorMessage && bookings.length === 0 ? (
            <div className="client-bookings-state" role="status">
              <strong>No bookings yet</strong>
              <p>
                Book a service from the marketplace and it will appear here with its
                provider, date, status, and price.
              </p>
            </div>
          ) : null}

          {sortedBookings.length > 0 ? (
            <div className="bookings-list">
              {sortedBookings.map((booking) => {
                const status = normalizeStatus(booking.status?.name);
                const price = formatBookingPrice(booking.totalPrice);
                const canCreateReview = status === "completed" && !booking.review;

                return (
                  <article key={booking.id} className="booking-list-card">
                    <div className="booking-list-card__header">
                      <div>
                        <span className="eyebrow">Service booking</span>
                        <h2>{booking.service?.title ?? "Service booking"}</h2>
                      </div>
                      <span
                        className={`booking-list-card__status booking-list-card__status--${status}`}
                      >
                        {statusLabels[status]}
                      </span>
                    </div>

                    <div className="booking-list-card__meta">
                      <div>
                        <strong>Provider</strong>
                        <span>
                          {booking.provider?.displayName ?? "Provider unavailable"}
                        </span>
                      </div>
                      <div>
                        <strong>Date</strong>
                        <span>{formatDateTime(booking.bookingDate)}</span>
                      </div>
                      {price ? (
                        <div>
                          <strong>Price</strong>
                          <span>{price}</span>
                        </div>
                      ) : null}
                    </div>

                    {booking.notes ? (
                      <p className="booking-list-card__notes">Notes: {booking.notes}</p>
                    ) : null}

                    <section className="booking-review-section">
                      <div className="booking-review-section__header">
                        <div>
                          <strong>Review</strong>
                          <p>
                            {booking.review
                              ? "Your feedback has been saved for this completed booking."
                              : canCreateReview
                                ? "Leave one review for this completed booking."
                                : "Reviews unlock only after the booking reaches completed status."}
                          </p>
                        </div>
                      </div>

                      {booking.review ? (
                        <div className="booking-review-summary">
                          {reviewSuccessMessages[booking.id] ? (
                            <p className="auth-form__success">
                              {reviewSuccessMessages[booking.id]}
                            </p>
                          ) : null}
                          <div className="booking-review-summary__header">
                            <span className="booking-review-rating">
                              {booking.review.rating}/5
                            </span>
                            <span>{formatDateTime(booking.review.createdAt)}</span>
                          </div>
                          <p>
                            {booking.review.comment?.trim() ||
                              "No written comment was added."}
                          </p>
                        </div>
                      ) : null}

                      {!booking.review && canCreateReview ? (
                        <ReviewForm
                          bookingId={booking.id}
                          onCreated={(review) => handleReviewCreated(booking.id, review)}
                        />
                      ) : null}

                      {!booking.review && !canCreateReview ? (
                        <p className="booking-review-note">
                          Complete bookings can be reviewed once. Pending and confirmed
                          bookings cannot receive reviews yet.
                        </p>
                      ) : null}
                    </section>
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    </ClientLayout>
  );
};
