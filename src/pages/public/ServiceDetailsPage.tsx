import { ApiError } from "@/api/api";
import { useDraft } from "@/hooks/useDraft";
import { createBooking } from "@/services/booking.service";
import { ReviewsList } from "@/components/reviews/ReviewsList";
import { PublicLayout } from "@/layouts/PublicLayout";
import { routePaths } from "@/routes/routePaths";
import { conversationService } from "@/services/conversation.service";
import { favoriteService } from "@/services/favorite.service";
import {
  getPublicProviderProfile,
  type PublicProviderProfile,
} from "@/services/provider.service";
import { getServiceById } from "@/services/service.service";
import type { ServiceApiDetails } from "@/types/service.types";
import { getAuthUser, isAuthenticated } from "@/utils/auth";
import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const openConversationWidget = (conversation: unknown) => {
  window.dispatchEvent(
    new CustomEvent("quickfix:open-conversation", {
      detail: { conversation },
    }),
  );
};

const toDatetimeLocalValue = (dateValue: string) => {
  const date = new Date(dateValue);
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);

  return localDate.toISOString().slice(0, 16);
};

const formatAvailabilitySlot = (startTime: string, endTime: string) => {
  const start = new Date(startTime);
  const end = new Date(endTime);

  return `${start.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  })}, ${start.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })} - ${end.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

export const ServiceDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceApiDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [bookingDate, setBookingDate] = useDraft("booking-date", "");
  const [notes, setNotes] = useDraft("booking-notes", "");
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [isStartingConversation, setIsStartingConversation] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);
  const [providerProfile, setProviderProfile] = useState<PublicProviderProfile | null>(
    null,
  );

  const authUser = getAuthUser();
  const canBook = isAuthenticated() && authUser?.role === "client";
  const canStartConversation = canBook;
  const canManageFavorites = canBook;

  useEffect(() => {
    const serviceId = Number(id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      setErrorMessage("The requested service id is invalid.");
      setIsLoading(false);
      return;
    }

    const loadService = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");
        const response = await getServiceById(serviceId, null);
        setService(response);
        try {
          setProviderProfile(await getPublicProviderProfile(response.provider.id));
        } catch {
          setProviderProfile(null);
        }
      } catch (error) {
        if (error instanceof ApiError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("We could not load the requested service.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void loadService();
  }, [id]);

  useEffect(() => {
    if (!canManageFavorites || !service?.provider.id) {
      setIsFavorite(false);
      return;
    }

    const loadFavorites = async () => {
      try {
        setFavoriteError("");
        const response = await favoriteService.getMyFavorites();
        setIsFavorite(
          response.favorites.some((favorite) => favorite.providerId === service.provider.id),
        );
      } catch (error) {
        if (error instanceof ApiError) {
          setFavoriteError(error.message);
        } else {
          setFavoriteError("We could not load favorite status right now.");
        }
      }
    };

    void loadFavorites();
  }, [canManageFavorites, service?.provider.id]);

  const handleBookingSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!service) {
      return;
    }

    if (!bookingDate) {
      setBookingError("Choose a booking date and time first.");
      setBookingSuccess("");
      return;
    }

    try {
      setIsSubmittingBooking(true);
      setBookingError("");
      setBookingSuccess("");

      await createBooking({
        serviceId: service.id,
        bookingDate: new Date(bookingDate).toISOString(),
        notes: notes.trim() || undefined,
      });

      setBookingSuccess("Booking created successfully.");
      setNotes("");
      setBookingDate("");
    } catch (error) {
      if (error instanceof ApiError) {
        setBookingError(error.message);
      } else {
        setBookingError("We could not create your booking right now.");
      }
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!service?.provider) {
      return;
    }

    try {
      setFavoriteError("");
      setIsFavoriteLoading(true);

      if (isFavorite) {
        await favoriteService.removeFavorite(service.provider.id);
        setIsFavorite(false);
        return;
      }

      await favoriteService.addFavorite(service.provider.id);
      setIsFavorite(true);
    } catch (error) {
      if (error instanceof ApiError) {
        setFavoriteError(error.message);
      } else {
        setFavoriteError("We could not update favorite status right now.");
      }
    } finally {
      setIsFavoriteLoading(false);
    }
  };

  const handleStartConversation = async () => {
    if (!service) {
      return;
    }

    if (!canStartConversation) {
      navigate(routePaths.login);
      return;
    }

    try {
      setConversationError("");
      setIsStartingConversation(true);
      const response = await conversationService.createConversation({
        serviceId: service.id,
      });
      openConversationWidget(response.conversation);
    } catch (error) {
      if (error instanceof ApiError) {
        setConversationError(error.message);
      } else {
        setConversationError("We could not start this conversation right now.");
      }
    } finally {
      setIsStartingConversation(false);
    }
  };

  if (isLoading) {
    return (
      <PublicLayout>
        <section className="section service-details">
          <div className="container">
            <div className="service-details__panel">
              <span className="eyebrow">Loading service</span>
              <h1>We are loading the selected service.</h1>
              <p>Please wait a moment.</p>
            </div>
          </div>
        </section>
      </PublicLayout>
    );
  }

  if (!service) {
    return (
      <PublicLayout>
        <section className="section service-details">
          <div className="container">
            <div className="service-details__panel">
              <span className="eyebrow">Service not found</span>
              <h1>We could not find the service you requested.</h1>
              <p>
                {errorMessage ||
                  "The selected service may not exist yet, or the link may be incomplete."}
              </p>
              <Link className="button" to="/">
                Back to homepage
              </Link>
            </div>
          </div>
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="section service-details">
        <div className="container">
          <div className="service-details__hero">
            <div>
              <span className="eyebrow">{service.category.name}</span>
              <h1>{service.title}</h1>
              <p>
                {service.description ??
                  "No detailed description is available yet for this service."}
              </p>
            </div>

            <div className="service-details__stats">
              <div className="service-details__meta-card">
                <h2>Provider</h2>
                <Link
                  className="service-details__provider-link"
                  to={`/providers/${service.provider.id}`}
                >
                  {service.provider.displayName}
                </Link>
                <p>
                  {providerProfile?.provider.bio ??
                    service.provider.description ??
                    "Provider description will appear here when available."}
                </p>
                {canStartConversation ? (
                  <div className="service-details__provider-actions">
                    <button
                      className="button service-details__message-button"
                      disabled={isStartingConversation}
                      type="button"
                      onClick={() => void handleStartConversation()}
                    >
                      {isStartingConversation ? "Opening inbox..." : "Message provider"}
                    </button>
                    {canManageFavorites ? (
                      <button
                        className={`service-card__favorite ${isFavorite ? "service-card__favorite--active" : ""}`}
                        disabled={isFavoriteLoading}
                        type="button"
                        onClick={() => void handleToggleFavorite()}
                      >
                        {isFavoriteLoading
                          ? "Saving..."
                          : isFavorite
                            ? "Favorited"
                            : "Add favorite"}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {conversationError || favoriteError ? (
                  <p className="auth-form__error">{conversationError || favoriteError}</p>
                ) : null}
              </div>

              <div className="service-details__meta-card">
                <h2>Pricing</h2>
                <strong>Starting from EUR {service.basePrice}</strong>
                <p>
                  {service.isActive ? "Available for booking" : "Currently unavailable"}
                </p>
              </div>
            </div>
          </div>

          <div className="service-details__content">
            <div className="service-details__panel">
              <h2>What is included</h2>
              <p>
                Review the provider profile, choose an open availability slot, and
                send the booking request with any extra notes the provider needs.
              </p>
              <ul className="service-details__highlights">
                <li>Provider: {service.provider.displayName}</li>
                <li>Category: {service.category.name}</li>
                <li>Status: {service.isActive ? "Active" : "Inactive"}</li>
              </ul>
            </div>

            <ReviewsList providerId={service.provider.id} />

            <aside className="service-details__sidebar">
              <div className="service-details__meta-card">
                <h2>Service summary</h2>
                <div className="service-details__meta-list">
                  <div>
                    <strong>Provider</strong>
                    <span>{service.provider.displayName}</span>
                  </div>
                  <div>
                    <strong>Category</strong>
                    <span>{service.category.name}</span>
                  </div>
                  <div>
                    <strong>Status</strong>
                    <span>{service.isActive ? "Available for booking" : "Unavailable"}</span>
                  </div>
                </div>
              </div>

              {canBook ? (
                <form className="auth-form" noValidate onSubmit={handleBookingSubmit}>
                  {providerProfile?.availability.length ? (
                    <div className="service-details__availability-picker">
                      <strong>Provider availability</strong>
                      <div>
                        {providerProfile.availability.map((slot) => (
                          <button
                            key={slot.id}
                            className={`service-details__slot-button ${
                              bookingDate === toDatetimeLocalValue(slot.startTime)
                                ? "service-details__slot-button--active"
                                : ""
                            }`}
                            type="button"
                            onClick={() =>
                              setBookingDate(toDatetimeLocalValue(slot.startTime))
                            }
                          >
                            {formatAvailabilitySlot(slot.startTime, slot.endTime)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="service-details__availability-picker">
                      <strong>Provider availability</strong>
                      <p>No open slots are published yet. You can still request a time.</p>
                    </div>
                  )}

                  <label className="auth-form__field">
                    <span>Booking date and time</span>
                    <input
                      className="auth-form__input"
                      min={new Date().toISOString().slice(0, 16)}
                      type="datetime-local"
                      value={bookingDate}
                      onChange={(event) => setBookingDate(event.target.value)}
                    />
                  </label>

                  <label className="auth-form__field">
                    <span>Notes</span>
                    <textarea
                      className="auth-form__input"
                      placeholder="Add any extra details for the provider"
                      rows={4}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                    />
                  </label>

                  <button
                    className="button auth-form__submit"
                    disabled={isSubmittingBooking}
                    type="submit"
                  >
                    {isSubmittingBooking ? "Creating booking..." : "Book this service"}
                  </button>

                  {bookingError ? (
                    <p className="auth-form__error">{bookingError}</p>
                  ) : null}
                  {bookingSuccess ? (
                    <p className="auth-form__success">{bookingSuccess}</p>
                  ) : null}
                </form>
              ) : (
                <Link className="button" to="/login">
                  Login as client to book
                </Link>
              )}
            </aside>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
