import { ApiError } from "@/api/api";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ClientLayout } from "@/layouts/ClientLayout";
import { ProviderLayout } from "@/layouts/ProviderLayout";
import { PublicLayout } from "@/layouts/PublicLayout";
import { routePaths } from "@/routes/routePaths";
import type { AuthUserRole } from "@/services/auth.service";
import {
  getPublicProviderProfile,
  type PublicProviderProfile,
} from "@/services/provider.service";
import { getAuthUser, isAuthenticated } from "@/utils/auth";
import type { PropsWithChildren } from "react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

const formatRating = (rating: string | number | null) => {
  if (rating === null || rating === undefined) {
    return "No rating yet";
  }

  const numericRating = Number(rating);

  if (Number.isNaN(numericRating)) {
    return "No rating yet";
  }

  return `${numericRating.toFixed(1)} / 5`;
};

const formatSlot = (startTime: string, endTime: string) => {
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

const ProviderProfileLayout = ({
  role,
  children,
}: PropsWithChildren<{ role: AuthUserRole | undefined }>) => {
  switch (role) {
    case "client":
      return <ClientLayout>{children}</ClientLayout>;
    case "provider":
      return <ProviderLayout>{children}</ProviderLayout>;
    case "admin":
    case "platform_admin":
      return <AdminLayout>{children}</AdminLayout>;
    default:
      return <PublicLayout>{children}</PublicLayout>;
  }
};

export const ProviderProfilePage = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState<PublicProviderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const user = isAuthenticated() ? getAuthUser() : null;

  const providerId = useMemo(() => Number(id), [id]);

  useEffect(() => {
    if (!Number.isInteger(providerId) || providerId <= 0) {
      setErrorMessage("The requested provider link is invalid.");
      setIsLoading(false);
      return;
    }

    const loadProviderProfile = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");
        setProfile(await getPublicProviderProfile(providerId));
      } catch (error) {
        if (error instanceof ApiError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("We could not load this provider profile right now.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void loadProviderProfile();
  }, [providerId]);

  return (
    <ProviderProfileLayout role={user?.role}>
      <section className="section provider-profile-page">
        <div className="container">
          {isLoading ? (
            <div className="service-details__panel">
              <span className="eyebrow">Loading provider</span>
              <h1>Preparing provider profile.</h1>
              <p>Please wait a moment.</p>
            </div>
          ) : null}

          {!isLoading && errorMessage ? (
            <div className="service-details__panel">
              <span className="eyebrow">Provider unavailable</span>
              <h1>We could not show this provider.</h1>
              <p>{errorMessage}</p>
              <Link className="button" to={routePaths.services}>
                Back to services
              </Link>
            </div>
          ) : null}

          {!isLoading && profile ? (
            <>
              <div className="provider-profile-hero">
                <div>
                  <span className="eyebrow">
                    {profile.provider.isVerified ? "Verified provider" : "Provider profile"}
                  </span>
                  <h1>{profile.provider.displayName}</h1>
                  <p>
                    {profile.provider.bio ||
                      profile.provider.description ||
                      "This provider has not added a public bio yet."}
                  </p>
                  {profile.provider.website ? (
                    <a
                      className="provider-profile-hero__website"
                      href={profile.provider.website}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Visit website
                    </a>
                  ) : null}
                </div>

                <div className="provider-profile-hero__meta">
                  <div>
                    <strong>{formatRating(profile.provider.averageRating)}</strong>
                    <span>Average rating</span>
                  </div>
                  <div>
                    <strong>{profile.services.length}</strong>
                    <span>Active services</span>
                  </div>
                  <div>
                    <strong>{profile.availability.length}</strong>
                    <span>Open slots</span>
                  </div>
                </div>
              </div>

              <div className="provider-profile-grid">
                <section className="service-details__panel">
                  <h2>Services by {profile.provider.displayName}</h2>
                  {profile.services.length > 0 ? (
                    <div className="provider-profile-services">
                      {profile.services.map((service) => (
                        <article key={service.id} className="provider-profile-service">
                          <div>
                            <span>{service.category?.name ?? "Uncategorized"}</span>
                            <h3>{service.title}</h3>
                            <p>
                              {service.description ??
                                "No description is available for this service yet."}
                            </p>
                          </div>
                          <div className="provider-profile-service__actions">
                            <strong>EUR {service.basePrice}</strong>
                            <Link className="button" to={`${routePaths.services}/${service.id}`}>
                              Book service
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p>This provider does not have active services right now.</p>
                  )}
                </section>

                <aside className="provider-profile-sidebar">
                  <div className="service-details__meta-card">
                    <h2>Availability</h2>
                    {profile.availability.length > 0 ? (
                      <div className="provider-profile-slots">
                        {profile.availability.map((slot) => (
                          <span key={slot.id}>
                            {formatSlot(slot.startTime, slot.endTime)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p>No open availability slots are published yet.</p>
                    )}
                  </div>

                  <div className="service-details__meta-card">
                    <h2>Recent reviews</h2>
                    {profile.reviews.length > 0 ? (
                      <div className="provider-profile-reviews">
                        {profile.reviews.map((review) => (
                          <article key={review.id}>
                            <strong>{review.rating} / 5</strong>
                            <p>{review.comment ?? "No written comment."}</p>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p>No public reviews yet.</p>
                    )}
                  </div>
                </aside>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </ProviderProfileLayout>
  );
};
