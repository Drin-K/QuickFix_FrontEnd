import { ApiError } from "@/api/api";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ClientLayout } from "@/layouts/ClientLayout";
import { PublicLayout } from "@/layouts/PublicLayout";
import { ProviderLayout } from "@/layouts/ProviderLayout";
import { routePaths } from "@/routes/routePaths";
import type { AuthUserRole } from "@/services/auth.service";
import { conversationService } from "@/services/conversation.service";
import { favoriteService } from "@/services/favorite.service";
import { getCategories, getServices } from "@/services/service.service";
import type { ServiceApiCategory, ServiceApiListItem } from "@/types/service.types";
import { getAuthUser, isAuthenticated } from "@/utils/auth";
import type { PropsWithChildren } from "react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./homepage.css";
import "./servicesPage.css";

const openConversationWidget = (conversation: unknown) => {
  window.dispatchEvent(
    new CustomEvent("quickfix:open-conversation", {
      detail: { conversation },
    }),
  );
};

const ServicesPageContent = () => {
  const navigate = useNavigate();
  const authUser = getAuthUser();
  const [services, setServices] = useState<ServiceApiListItem[]>([]);
  const [categories, setCategories] = useState<ServiceApiCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [conversationError, setConversationError] = useState("");
  const [favoriteError, setFavoriteError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [favoriteProviderIds, setFavoriteProviderIds] = useState<number[]>([]);
  const [startingConversationServiceId, setStartingConversationServiceId] = useState<
    number | null
  >(null);
  const [pendingFavoriteProviderId, setPendingFavoriteProviderId] = useState<number | null>(
    null,
  );
  const canStartConversation = isAuthenticated() && authUser?.role === "client";
  const canManageFavorites = canStartConversation;
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch =
        !normalizedSearchQuery ||
        [
          service.title,
          service.description,
          service.provider?.displayName,
          service.category?.name,
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(normalizedSearchQuery));

      const matchesCategory =
        !selectedCategoryId || String(service.category?.id ?? "") === selectedCategoryId;

      return matchesSearch && matchesCategory;
    });
  }, [normalizedSearchQuery, selectedCategoryId, services]);

  useEffect(() => {
    const loadServices = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const [servicesResponse, categoriesResponse] = await Promise.all([
          getServices({ tenantId: null }),
          getCategories({ tenantId: null }).catch(() => ({ categories: [] })),
        ]);

        setServices(servicesResponse.services);
        setCategories(categoriesResponse.categories);
      } catch (error) {
        setServices([]);
        setCategories([]);

        if (error instanceof ApiError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("We could not load services right now.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void loadServices();
  }, []);

  useEffect(() => {
    if (!canManageFavorites) {
      setFavoriteProviderIds([]);
      return;
    }

    const loadFavorites = async () => {
      try {
        setFavoriteError("");
        const response = await favoriteService.getMyFavorites();
        setFavoriteProviderIds(response.favorites.map((favorite) => favorite.providerId));
      } catch (error) {
        if (error instanceof ApiError) {
          setFavoriteError(error.message);
        } else {
          setFavoriteError("We could not load favorite providers right now.");
        }
      }
    };

    void loadFavorites();
  }, [canManageFavorites]);

  const handleStartConversation = async (serviceId: number) => {
    if (!canStartConversation) {
      navigate(routePaths.login);
      return;
    }

    try {
      setConversationError("");
      setStartingConversationServiceId(serviceId);
      const response = await conversationService.createConversation({ serviceId });
      openConversationWidget(response.conversation);
    } catch (error) {
      if (error instanceof ApiError) {
        setConversationError(error.message);
      } else {
        setConversationError("We could not start this conversation right now.");
      }
    } finally {
      setStartingConversationServiceId(null);
    }
  };

  const handleToggleFavorite = async (providerId: number) => {
    try {
      setFavoriteError("");
      setPendingFavoriteProviderId(providerId);

      if (favoriteProviderIds.includes(providerId)) {
        await favoriteService.removeFavorite(providerId);
        setFavoriteProviderIds((current) =>
          current.filter((currentProviderId) => currentProviderId !== providerId),
        );
        return;
      }

      await favoriteService.addFavorite(providerId);
      setFavoriteProviderIds((current) => [...current, providerId]);
    } catch (error) {
      if (error instanceof ApiError) {
        setFavoriteError(error.message);
      } else {
        setFavoriteError("We could not update favorites right now.");
      }
    } finally {
      setPendingFavoriteProviderId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="hp marketplace-page">
        <section className="hp-section marketplace-page__hero-shell">
          <div className="hp-container">
            <div className="marketplace-hero marketplace-hero--state">
              <span className="hp-hero__tag">Loading marketplace</span>
              <h1 className="hp-hero__title">Preparing live services for you.</h1>
              <p className="hp-hero__desc">
                We are loading the latest providers, categories, and active listings.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="hp marketplace-page">
      <section className="hp-section hp-section--tint marketplace-page__section">
        <div className="hp-container">
          <div className="hp-section__head">
            <h2>Find the right service</h2>
            <p>Search by service or provider, then narrow results by category.</p>
          </div>
          <div className="marketplace-filters">
            <label className="marketplace-filter-field marketplace-filter-field--search">
              <span>Search</span>
              <input
                placeholder="Search services or providers"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>

            <label className="marketplace-filter-field">
              <span>Category</span>
              <select
                value={selectedCategoryId}
                onChange={(event) => setSelectedCategoryId(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            {(searchQuery || selectedCategoryId) && (
              <button
                className="hp-btn hp-btn--outline marketplace-filter-clear"
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategoryId("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="hp-section marketplace-page__section" id="marketplace-listings">
        <div className="hp-container">
          <div className="hp-section__head">
            <h2>Available services</h2>
            <p>
              Showing {filteredServices.length} of {services.length} active listings.
            </p>
          </div>

          {errorMessage ? (
            <div className="marketplace-state" role="alert">
              <span className="hp-hero__tag">Unable to load services</span>
              <h2>We could not show the marketplace right now.</h2>
              <p>{errorMessage}</p>
            </div>
          ) : null}

          {conversationError ? (
            <div className="marketplace-notice" role="alert">
              {conversationError}
            </div>
          ) : null}

          {favoriteError ? (
            <div className="marketplace-notice" role="alert">
              {favoriteError}
            </div>
          ) : null}

          {!errorMessage && services.length === 0 ? (
            <div className="marketplace-state">
              <span className="hp-hero__tag">No services yet</span>
              <h2>The marketplace does not have active listings right now.</h2>
              <p>Check back later after providers publish new services.</p>
            </div>
          ) : null}

          {!errorMessage && services.length > 0 && filteredServices.length === 0 ? (
            <div className="marketplace-state">
              <span className="hp-hero__tag">No matches</span>
              <h2>No services match your filters.</h2>
              <p>Try another search term or choose a different category.</p>
            </div>
          ) : null}

          {!errorMessage && filteredServices.length > 0 ? (
            <div className="marketplace-grid">
              {filteredServices.map((service) => {
                const providerId = service.provider?.id ?? null;
                const isFavorite = providerId !== null && favoriteProviderIds.includes(providerId);

                return (
                  <article key={service.id} className="marketplace-card">
                    <div className="marketplace-card__top">
                      <span className="marketplace-card__category">
                        {service.category?.name ?? "Uncategorized"}
                      </span>
                      <strong className="marketplace-card__price">EUR {service.basePrice}</strong>
                    </div>

                    <h3>{service.title}</h3>
                    <p>
                      {service.description ??
                        "No description is available yet for this service."}
                    </p>

                    <div className="marketplace-card__provider">
                      <span className="marketplace-card__provider-label">Provider</span>
                      {service.provider ? (
                        <Link
                          className="marketplace-card__provider-link"
                          to={`/providers/${service.provider.id}`}
                        >
                          {service.provider.displayName}
                        </Link>
                      ) : (
                        <strong>Provider information unavailable</strong>
                      )}
                    </div>

                    <div className="marketplace-card__actions">
                      <Link
                        className="hp-btn hp-btn--primary marketplace-card__action"
                        to={`${routePaths.services}/${service.id}`}
                      >
                        View details
                      </Link>

                      {canManageFavorites && providerId !== null ? (
                        <button
                          className={`hp-btn hp-btn--outline marketplace-card__action ${
                            isFavorite ? "marketplace-card__action--active" : ""
                          }`}
                          disabled={pendingFavoriteProviderId === providerId}
                          type="button"
                          onClick={() => void handleToggleFavorite(providerId)}
                        >
                          {pendingFavoriteProviderId === providerId
                            ? "Saving..."
                            : isFavorite
                              ? "Favorited"
                              : "Add favorite"}
                        </button>
                      ) : null}

                      {canStartConversation && service.provider ? (
                        <button
                          className="hp-btn hp-btn--outline marketplace-card__action"
                          disabled={startingConversationServiceId === service.id}
                          type="button"
                          onClick={() => void handleStartConversation(service.id)}
                        >
                          {startingConversationServiceId === service.id
                            ? "Opening..."
                            : "Message provider"}
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};

const ServicesPageLayout = ({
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

export const ServicesPage = () => {
  const user = isAuthenticated() ? getAuthUser() : null;

  return (
    <ServicesPageLayout role={user?.role}>
      <ServicesPageContent />
    </ServicesPageLayout>
  );
};
