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
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import "./servicesPage.css";

// The public Home Care trade spans several marketplace categories.
const homeCareCategories = new Set(["handyman", "painting", "cleaning", "gardening"]);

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
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get("q") ?? "";
  const selectedCategoryId = params.get("category") ?? "";
  const [attempt, setAttempt] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const updateFilters = (query: string, category: string) => {
    const next = new URLSearchParams(params);
    if (query) next.set("q", query);
    else next.delete("q");
    if (category) next.set("category", category);
    else next.delete("category");
    setParams(next, { replace: true, preventScrollReset: true });
  };

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      event.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const [favoriteProviderIds, setFavoriteProviderIds] = useState<number[]>([]);
  const [startingConversationServiceId, setStartingConversationServiceId] = useState<
    number | null
  >(null);
  const [pendingFavoriteProviderId, setPendingFavoriteProviderId] = useState<
    number | null
  >(null);
  const canStartConversation = isAuthenticated() && authUser?.role === "client";
  const canManageFavorites = canStartConversation;
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch =
        !normalizedSearchQuery ||
        (normalizedSearchQuery === "home care" &&
          homeCareCategories.has(service.category?.name?.trim().toLowerCase() ?? "")) ||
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
    let active = true;
    const loadServices = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const [servicesResponse, categoriesResponse] = await Promise.all([
          getServices({ tenantId: null }),
          getCategories({ tenantId: null }).catch(() => ({ categories: [] })),
        ]);

        if (!active) return;
        setServices(servicesResponse.services);
        setCategories(categoriesResponse.categories);
      } catch (error) {
        if (!active) return;
        setServices([]);
        setCategories([]);

        if (error instanceof ApiError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("We could not load services right now.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadServices();
    return () => {
      active = false;
    };
  }, [attempt]);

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

  return (
    <div className="hp marketplace-page">
      <section className="hp-section hp-section--tint marketplace-page__section">
        <div className="hp-container">
          <div className="hp-section__head">
            <h1>Find the right service.</h1>
            <p>Search by service or provider, then narrow results by category.</p>
          </div>
          <div className="marketplace-filters">
            <label className="marketplace-filter-field marketplace-filter-field--search">
              <span>
                Search <kbd aria-hidden="true">Ctrl + /</kbd>
              </span>
              <input
                placeholder="Search services or providers"
                ref={search}
                type="search"
                aria-keyshortcuts="Control+/ Meta+/"
                value={searchQuery}
                onChange={(event) =>
                  updateFilters(event.target.value, selectedCategoryId)
                }
              />
            </label>

            <label className="marketplace-filter-field">
              <span>Category</span>
              <select
                aria-label="Category"
                value={selectedCategoryId}
                onChange={(event) => updateFilters(searchQuery, event.target.value)}
              >
                <option value="">All categories</option>
                {selectedCategoryId &&
                  !categories.some((item) => String(item.id) === selectedCategoryId) && (
                    <option value={selectedCategoryId}>
                      {isLoading ? "Loading category…" : "Unavailable category"}
                    </option>
                  )}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            {(searchQuery || selectedCategoryId) && (
              <button
                className="button button--ghost marketplace-filter-clear"
                type="button"
                onClick={() => {
                  updateFilters("", "");
                  search.current?.focus();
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
            {normalizedSearchQuery === "home care" && (
              <p>Home Care includes handyman work, painting, cleaning and gardening.</p>
            )}
            <p role="status" aria-live="polite">
              {isLoading
                ? "Loading services…"
                : errorMessage
                  ? "Listings unavailable"
                  : `Showing ${filteredServices.length} of ${services.length} active listings.`}
            </p>
          </div>

          {isLoading && <div className="marketplace-loading" aria-hidden="true" />}
          {errorMessage ? (
            <div className="marketplace-state" role="alert">
              <h2>We could not show the marketplace right now.</h2>
              <p>{errorMessage}</p>
              <button
                type="button"
                className="button"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Try again
              </button>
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

          {!isLoading && !errorMessage && services.length === 0 ? (
            <div className="marketplace-state">
              <h2>The marketplace does not have active listings right now.</h2>
              <p>Check back later after providers publish new services.</p>
            </div>
          ) : null}

          {!isLoading &&
          !errorMessage &&
          services.length > 0 &&
          filteredServices.length === 0 ? (
            <div className="marketplace-state">
              <h2>No services match your filters.</h2>
              <p>Try another search term or choose a different category.</p>
            </div>
          ) : null}

          {!isLoading && !errorMessage && filteredServices.length > 0 ? (
            <div className="marketplace-grid">
              {filteredServices.map((service) => {
                const providerId = service.provider?.id ?? null;
                const isFavorite =
                  providerId !== null && favoriteProviderIds.includes(providerId);

                return (
                  <article key={service.id} className="marketplace-card">
                    <div className="marketplace-card__top">
                      <span className="marketplace-card__category">
                        {service.category?.name ?? "Uncategorized"}
                      </span>
                      <strong className="marketplace-card__price">
                        EUR {service.basePrice}
                      </strong>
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
                        className="button marketplace-card__action"
                        to={`${routePaths.services}/${service.id}`}
                      >
                        View details
                      </Link>

                      {canManageFavorites && providerId !== null ? (
                        <button
                          className={`button button--ghost marketplace-card__action ${
                            isFavorite ? "marketplace-card__action--active" : ""
                          }`}
                          aria-pressed={isFavorite}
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
                          className="button button--ghost marketplace-card__action"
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
