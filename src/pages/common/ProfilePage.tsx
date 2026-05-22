import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ApiError } from "@/api/api";
import { changePassword, getMe, type MeResponse, updateMe } from "@/api/usersApi";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ClientLayout } from "@/layouts/ClientLayout";
import { ProviderLayout } from "@/layouts/ProviderLayout";
import { routePaths } from "@/routes/routePaths";
import type { AuthUserRole } from "@/services/auth.service";
import {
  getProviderProfile,
  updateProviderProfile,
  type ProviderProfileResponse,
} from "@/services/provider.service";
import {
  clearAuthSession,
  getAuthUser,
  setActiveTenantId,
  setAuthUser,
} from "@/utils/auth";

type ProfileFormState = {
  fullName: string;
  phone: string;
  providerDisplayName: string;
  providerDescription: string;
  providerAddress: string;
};

type FeedbackState = {
  tone: "info" | "error";
  message: string;
} | null;

type PasswordFormState = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type ProfileField = {
  label: string;
  value: string;
};

const PROVIDER_PROFILE_UPDATES_ENABLED = true;

const getLayoutForRole = (role: AuthUserRole | undefined) => {
  if (role === "provider") {
    return ProviderLayout;
  }

  if (role === "admin" || role === "platform_admin") {
    return AdminLayout;
  }

  return ClientLayout;
};

const getRoleLabel = (role: AuthUserRole | undefined) => {
  switch (role) {
    case "provider":
      return "Provider";
    case "admin":
      return "Admin";
    case "platform_admin":
      return "Platform admin";
    case "client":
      return "Client";
    default:
      return "User";
  }
};

const getRoleDescription = (role: AuthUserRole | undefined) => {
  switch (role) {
    case "provider":
      return "Review your business details, contact information, and verification status.";
    case "admin":
    case "platform_admin":
      return "Keep your account details clear and review your current access context.";
    case "client":
    default:
      return "Review your personal details and keep your account ready for future bookings.";
  }
};

const getDashboardRoute = (role: AuthUserRole | undefined) => {
  switch (role) {
    case "provider":
      return routePaths.providerHome;
    case "admin":
    case "platform_admin":
      return routePaths.adminDashboard;
    case "client":
      return routePaths.clientHome;
    default:
      return routePaths.dashboard;
  }
};

const getInitials = (fullName: string) =>
  fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

const getWorkspaceLabel = (user: MeResponse) => {
  if (user.tenant?.name) {
    return user.tenant.name;
  }

  return "Assigned workspace";
};

const getStatusLabel = (user: MeResponse, providerProfile: ProviderProfileResponse | null) => {
  if (user.role === "provider") {
    return providerProfile?.provider.isVerified || user.provider?.isVerified
      ? "Verified"
      : "Pending verification";
  }

  return "Active";
};

const getProviderTypeLabel = (
  providerProfile: ProviderProfileResponse | null,
  user: MeResponse,
) => {
  const type = providerProfile?.provider.type ?? user.provider?.type;

  if (type === "company") {
    return "Company";
  }

  if (type === "individual") {
    return "Individual";
  }

  return "Not set";
};

const buildFormState = (user: MeResponse): ProfileFormState => ({
  fullName: user.fullName,
  phone: user.phone ?? "",
  providerDisplayName: user.provider?.displayName ?? "",
  providerDescription: user.provider?.description ?? "",
  providerAddress: user.provider?.address ?? "",
});

const buildPasswordFormState = (): PasswordFormState => ({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const renderDefinitionCard = (title: string, fields: ProfileField[], extraClassName?: string) => (
  <article className={extraClassName ?? "profile-section-card"}>
    <h3>{title}</h3>
    <dl className="profile-definition-list">
      {fields.map((field) => (
        <div key={field.label}>
          <dt>{field.label}</dt>
          <dd>{field.value}</dd>
        </div>
      ))}
    </dl>
  </article>
);

export const ProfilePage = () => {
  const navigate = useNavigate();
  const storedUser = getAuthUser();
  const activeRole = storedUser?.role;

  const [user, setUserState] = useState<MeResponse | null>(null);
  const [providerProfile, setProviderProfile] = useState<ProviderProfileResponse | null>(null);
  const [formValues, setFormValues] = useState<ProfileFormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerDetailsError, setProviderDetailsError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [passwordFormValues, setPasswordFormValues] = useState<PasswordFormState>(
    buildPasswordFormState(),
  );
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<FeedbackState>(null);

  const role = user?.role ?? activeRole;
  const Layout = useMemo(() => getLayoutForRole(role), [role]);

  const loadProfile = async () => {
    setLoading(true);
    setErrorMessage(null);
    setProviderDetailsError(null);
    setFeedback(null);
    setPasswordFeedback(null);

    try {
      const profile = await getMe();

      setAuthUser(profile);
      if (profile.tenantId) {
        setActiveTenantId(profile.tenantId);
      }

      setUserState(profile);
      setFormValues(buildFormState(profile));

      if (profile.role === "provider" && profile.provider) {
        try {
          const providerDetails = await getProviderProfile();
          setProviderProfile(providerDetails);
        } catch (error) {
          setProviderProfile(null);
          setProviderDetailsError(
            error instanceof Error ? error.message : "Provider details could not be loaded.",
          );
        }
      } else {
        setProviderProfile(null);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthSession();
        navigate(routePaths.login);
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    navigate(routePaths.home);
  };

  const handleFieldChange = (field: keyof ProfileFormState, value: string) => {
    setFormValues((current) => (current ? { ...current, [field]: value } : current));
    if (feedback) {
      setFeedback(null);
    }
  };

  const handlePasswordFieldChange = (
    field: keyof PasswordFormState,
    value: string,
  ) => {
    setPasswordFormValues((current) => ({ ...current, [field]: value }));
    if (passwordFeedback) {
      setPasswordFeedback(null);
    }
  };

  const handleStartEditing = () => {
    if (!user) {
      return;
    }

    setFormValues(buildFormState(user));
    setIsEditing(true);
    setFeedback(null);
  };

  const handleCancelEditing = () => {
    if (!user) {
      return;
    }

    setFormValues(buildFormState(user));
    setIsEditing(false);
    setFeedback(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user || !formValues) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      let nextUser = user;

      if (user.role === "provider" && user.provider) {
        const nextProviderProfile = await updateProviderProfile({
          displayName: formValues.providerDisplayName.trim(),
          description: formValues.providerDescription.trim() || undefined,
          address: formValues.providerAddress.trim() || undefined,
        });

        nextUser = {
          ...user,
          provider: {
            ...user.provider,
            type: nextProviderProfile.provider.type,
            displayName: nextProviderProfile.provider.displayName,
            description: nextProviderProfile.provider.description,
            cityId: nextProviderProfile.provider.cityId,
            address: nextProviderProfile.provider.address,
            isVerified: nextProviderProfile.provider.isVerified,
            averageRating:
              nextProviderProfile.provider.averageRating !== null
                ? String(nextProviderProfile.provider.averageRating)
                : null,
          },
        };

        setProviderProfile(nextProviderProfile);
      } else {
        const updatedUser = await updateMe({
          fullName: formValues.fullName.trim(),
          phone: formValues.phone.trim() || null,
        });

        nextUser = {
          ...updatedUser,
          provider: updatedUser.provider ?? null,
        };
      }

      setAuthUser(nextUser);
      setUserState(nextUser);
      setFormValues(buildFormState(nextUser));
      setIsEditing(false);
      setFeedback({
        tone: "info",
        message:
          user.role === "provider"
            ? "Provider profile updated successfully."
            : "Profile updated successfully.",
      });
    } catch (error) {
      setFeedback({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Provider profile could not be updated.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (user?.role !== "client" && user?.role !== "provider") {
      return;
    }

    if (!passwordFormValues.currentPassword.trim()) {
      setPasswordFeedback({
        tone: "error",
        message: "Current password is required.",
      });
      return;
    }

    if (passwordFormValues.newPassword.trim().length < 6) {
      setPasswordFeedback({
        tone: "error",
        message: "New password must be at least 6 characters.",
      });
      return;
    }

    if (passwordFormValues.newPassword !== passwordFormValues.confirmPassword) {
      setPasswordFeedback({
        tone: "error",
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setIsChangingPassword(true);
    setPasswordFeedback(null);

    try {
      const response = await changePassword({
        currentPassword: passwordFormValues.currentPassword,
        newPassword: passwordFormValues.newPassword,
      });

      setPasswordFormValues(buildPasswordFormState());
      setPasswordFeedback({
        tone: "info",
        message: response.message,
      });
    } catch (error) {
      setPasswordFeedback({
        tone: "error",
        message: error instanceof Error ? error.message : "Password could not be changed.",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <section className="section profile-page">
          <div className="container">
            <div className="profile-state-card">
              <span className="eyebrow">Profile</span>
              <h1>Loading your profile</h1>
              <p>Your latest account details are being fetched now.</p>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  if (!user || !formValues) {
    return (
      <Layout>
        <section className="section profile-page">
          <div className="container">
            <div className="profile-state-card profile-state-card--error">
              <span className="eyebrow">Profile</span>
              <h1>Unable to load profile</h1>
              <p>{errorMessage ?? "Please login again and retry."}</p>
              <div className="profile-actions">
                <button className="button" type="button" onClick={() => void loadProfile()}>
                  Retry
                </button>
                <NavLink className="button button--ghost" to={routePaths.login}>
                  Go to login
                </NavLink>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  const roleLabel = getRoleLabel(user.role);
  const workspaceLabel = getWorkspaceLabel(user);
  const statusLabel = getStatusLabel(user, providerProfile);
  const providerVerified = statusLabel === "Verified";
  const dashboardRoute = getDashboardRoute(user.role);
  const isProvider = user.role === "provider" && Boolean(user.provider);
  const isAdmin = user.role === "admin" || user.role === "platform_admin";
  const canSaveProviderProfile = isProvider && PROVIDER_PROFILE_UPDATES_ENABLED;
  const canSaveAccountProfile = !isProvider;
  const canChangePassword = user.role === "client" || user.role === "provider";

  const personalFields: ProfileField[] = [{ label: "Full name", value: user.fullName }];
  const contactFields: ProfileField[] = [
    { label: "Email", value: user.email },
    { label: "Phone", value: user.phone || "Not added yet" },
  ];
  const roleStatusFields: ProfileField[] = [
    { label: "Role", value: roleLabel },
    { label: "Workspace", value: workspaceLabel },
    { label: "Status", value: statusLabel },
  ];
  const providerFields: ProfileField[] = isProvider
    ? [
        {
          label: "Display name",
          value: providerProfile?.provider.displayName || user.provider?.displayName || "Not set",
        },
        { label: "Provider type", value: getProviderTypeLabel(providerProfile, user) },
        {
          label: "Address",
          value: providerProfile?.provider.address || user.provider?.address || "Not added yet",
        },
        {
          label: "Description",
          value:
            providerProfile?.provider.description ||
            user.provider?.description ||
            "Not added yet",
        },
        {
          label: "Rating",
          value:
            providerProfile?.provider.averageRating?.toString() ||
            user.provider?.averageRating ||
            "No rating yet",
        },
        {
          label: "Verification",
          value: providerVerified ? "Verified" : "Pending verification",
        },
      ]
    : [];

  if (providerProfile?.individualDetails) {
    providerFields.push(
      {
        label: "Profession title",
        value: providerProfile.individualDetails.professionTitle || "Not added yet",
      },
      {
        label: "Years of experience",
        value:
          providerProfile.individualDetails.yearsOfExperience !== null
            ? String(providerProfile.individualDetails.yearsOfExperience)
            : "Not added yet",
      },
      {
        label: "Bio",
        value: providerProfile.individualDetails.bio || "Not added yet",
      },
    );
  }

  if (providerProfile?.companyDetails) {
    providerFields.push(
      {
        label: "Business name",
        value: providerProfile.companyDetails.businessName || "Not added yet",
      },
      {
        label: "Business number",
        value: providerProfile.companyDetails.businessNumber || "Not added yet",
      },
      {
        label: "Website",
        value: providerProfile.companyDetails.website || "Not added yet",
      },
    );
  }

  const adminFields: ProfileField[] = isAdmin
    ? [
        { label: "Access level", value: roleLabel },
        { label: "Workspace", value: workspaceLabel },
        { label: "Account status", value: "Active" },
      ]
    : [];

  return (
    <Layout>
      <section className={`section profile-page profile-page--${user.role}`}>
        <div className="container">
          <div className="profile-hero">
            <div className="profile-hero__content">
              <span className="eyebrow">Profile</span>
              <h1>{user.fullName}</h1>
              <p>{getRoleDescription(user.role)}</p>

              <div className="profile-badges">
                <span className="profile-badge">{roleLabel}</span>
                <span className="profile-badge">{workspaceLabel}</span>
                {isProvider ? (
                  <span
                    className={
                      providerVerified
                        ? "profile-badge profile-badge--success"
                        : "profile-badge profile-badge--warning"
                    }
                  >
                    {statusLabel}
                  </span>
                ) : null}
              </div>
            </div>

            <aside className="profile-summary-card">
              <div className="profile-summary-card__avatar" aria-hidden="true">
                {getInitials(user.fullName) || "QF"}
              </div>

              <div>
                <strong>{user.email}</strong>
                <p>{user.phone || "No phone number on file yet."}</p>
              </div>

              <div className="profile-summary-grid">
                <article>
                  <span>Role</span>
                  <strong>{roleLabel}</strong>
                </article>
                <article>
                  <span>Status</span>
                  <strong>{statusLabel}</strong>
                </article>
                <article>
                  <span>Email</span>
                  <strong>{user.email}</strong>
                </article>
                <article>
                  <span>Phone</span>
                  <strong>{user.phone || "Not added yet"}</strong>
                </article>
              </div>
            </aside>
          </div>

          <div className="profile-grid">
            <div className="profile-stack">
              <section className="profile-panel">
                <div className="profile-panel__header">
                  <div>
                    <span className="eyebrow">Details</span>
                    <h2>Profile details</h2>
                  </div>
                </div>

                <div className="profile-section-grid">
                  {renderDefinitionCard("Personal information", personalFields)}
                  {renderDefinitionCard("Contact information", contactFields)}
                  {renderDefinitionCard("Role and status", roleStatusFields)}
                  {isProvider && providerFields.length > 0
                    ? renderDefinitionCard(
                        "Provider details",
                        providerFields,
                        "profile-section-card profile-section-card--provider",
                      )
                    : null}
                  {isAdmin && adminFields.length > 0
                    ? renderDefinitionCard("Admin info", adminFields)
                    : null}
                </div>

                {providerDetailsError ? (
                  <div className="profile-feedback profile-feedback--error">
                    {providerDetailsError}
                  </div>
                ) : null}
              </section>

              <section className="profile-panel">
                <div className="profile-panel__header">
                  <div>
                    <span className="eyebrow">Edit</span>
                    <h2>{isProvider ? "Edit provider details" : "Profile editing"}</h2>
                  </div>
                </div>

                {isProvider ? (
                  <form className="profile-form" onSubmit={handleSubmit}>
                    <div className="profile-form__toolbar">
                      <div className="profile-form__status">
                        <strong>
                          {isEditing ? "Editing provider details" : "Provider details"}
                        </strong>
                        <span>{isSaving ? "Saving changes..." : "Ready"}</span>
                      </div>

                      <div className="profile-form__actions">
                        {isEditing ? (
                          <>
                            <button
                              className="button button--ghost"
                              type="button"
                              onClick={handleCancelEditing}
                            >
                              Cancel
                            </button>
                            <button
                              className="button"
                              disabled={!canSaveProviderProfile || isSaving}
                              type="submit"
                            >
                              {isSaving ? "Saving..." : "Save changes"}
                            </button>
                          </>
                        ) : (
                          <button
                            className="button"
                            disabled={!canSaveProviderProfile}
                            type="button"
                            onClick={handleStartEditing}
                          >
                            Edit provider profile
                          </button>
                        )}
                      </div>
                    </div>

                    {feedback ? (
                      <div
                        className={
                          feedback.tone === "error"
                            ? "profile-feedback profile-feedback--error"
                            : "profile-feedback"
                        }
                      >
                        {feedback.message}
                      </div>
                    ) : null}

                    <div className="profile-form__grid">
                      <label className="auth-form__field">
                        <span>Provider display name</span>
                        <input
                          className="auth-form__input"
                          disabled={!isEditing || !canSaveProviderProfile}
                          value={formValues.providerDisplayName}
                          onChange={(event) =>
                            handleFieldChange("providerDisplayName", event.target.value)
                          }
                        />
                      </label>

                      <label className="auth-form__field">
                        <span>Provider address</span>
                        <input
                          className="auth-form__input"
                          disabled={!isEditing || !canSaveProviderProfile}
                          placeholder="Business address"
                          value={formValues.providerAddress}
                          onChange={(event) =>
                            handleFieldChange("providerAddress", event.target.value)
                          }
                        />
                      </label>

                      <label className="auth-form__field profile-form__field--wide">
                        <span>Provider description</span>
                        <textarea
                          className="auth-form__input profile-form__textarea"
                          disabled={!isEditing || !canSaveProviderProfile}
                          placeholder="Describe your services and specialties"
                          value={formValues.providerDescription}
                          onChange={(event) =>
                            handleFieldChange("providerDescription", event.target.value)
                          }
                        />
                      </label>
                    </div>
                  </form>
                ) : (
                  <form className="profile-form" onSubmit={handleSubmit}>
                    <div className="profile-form__toolbar">
                      <div className="profile-form__status">
                        <strong>{isEditing ? "Editing account details" : "Account details"}</strong>
                        <span>{isSaving ? "Saving changes..." : "Ready"}</span>
                      </div>

                      <div className="profile-form__actions">
                        {isEditing ? (
                          <>
                            <button
                              className="button button--ghost"
                              type="button"
                              onClick={handleCancelEditing}
                            >
                              Cancel
                            </button>
                            <button
                              className="button"
                              disabled={!canSaveAccountProfile || isSaving}
                              type="submit"
                            >
                              {isSaving ? "Saving..." : "Save changes"}
                            </button>
                          </>
                        ) : (
                          <button className="button" type="button" onClick={handleStartEditing}>
                            Edit profile
                          </button>
                        )}
                      </div>
                    </div>

                    {feedback ? (
                      <div
                        className={
                          feedback.tone === "error"
                            ? "profile-feedback profile-feedback--error"
                            : "profile-feedback"
                        }
                      >
                        {feedback.message}
                      </div>
                    ) : null}

                    <div className="profile-form__grid">
                      <label className="auth-form__field">
                        <span>Full name</span>
                        <input
                          className="auth-form__input"
                          disabled={!isEditing || isSaving}
                          value={formValues.fullName}
                          onChange={(event) =>
                            handleFieldChange("fullName", event.target.value)
                          }
                        />
                      </label>

                      <label className="auth-form__field">
                        <span>Phone</span>
                        <input
                          className="auth-form__input"
                          disabled={!isEditing || isSaving}
                          placeholder="Add a phone number"
                          value={formValues.phone}
                          onChange={(event) => handleFieldChange("phone", event.target.value)}
                        />
                      </label>

                      <label className="auth-form__field profile-form__field--wide">
                        <span>Email</span>
                        <input className="auth-form__input" disabled value={user.email} />
                      </label>
                    </div>
                  </form>
                )}
              </section>

              {canChangePassword ? (
                <section className="profile-panel">
                  <div className="profile-panel__header">
                    <div>
                      <span className="eyebrow">Security</span>
                      <h2>Change password</h2>
                    </div>
                  </div>

                  <form className="profile-form" onSubmit={handlePasswordSubmit}>
                    {passwordFeedback ? (
                      <div
                        className={
                          passwordFeedback.tone === "error"
                            ? "profile-feedback profile-feedback--error"
                            : "profile-feedback"
                        }
                      >
                        {passwordFeedback.message}
                      </div>
                    ) : null}

                    <div className="profile-form__grid">
                      <label className="auth-form__field">
                        <span>Current password</span>
                        <input
                          className="auth-form__input"
                          disabled={isChangingPassword}
                          type="password"
                          autoComplete="current-password"
                          value={passwordFormValues.currentPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange("currentPassword", event.target.value)
                          }
                        />
                      </label>

                      <label className="auth-form__field">
                        <span>New password</span>
                        <input
                          className="auth-form__input"
                          disabled={isChangingPassword}
                          type="password"
                          autoComplete="new-password"
                          value={passwordFormValues.newPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange("newPassword", event.target.value)
                          }
                        />
                      </label>

                      <label className="auth-form__field profile-form__field--wide">
                        <span>Confirm new password</span>
                        <input
                          className="auth-form__input"
                          disabled={isChangingPassword}
                          type="password"
                          autoComplete="new-password"
                          value={passwordFormValues.confirmPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange("confirmPassword", event.target.value)
                          }
                        />
                      </label>
                    </div>

                    <div className="profile-form__actions">
                      <button
                        className="button"
                        disabled={isChangingPassword}
                        type="submit"
                      >
                        {isChangingPassword ? "Changing password..." : "Change password"}
                      </button>
                    </div>
                  </form>
                </section>
              ) : null}
            </div>

            <aside className="profile-sidebar">
              <section className="profile-panel profile-panel--compact">
                <div className="profile-panel__header">
                  <div>
                    <span className="eyebrow">Actions</span>
                    <h2>Quick links</h2>
                  </div>
                </div>

                <div className="profile-actions profile-actions--stacked">
                  <NavLink className="button" to={dashboardRoute}>
                    Open workspace
                  </NavLink>
                  {user.role === "client" ? (
                    <NavLink className="button button--ghost" to={routePaths.myBookings}>
                      View bookings
                    </NavLink>
                  ) : null}
                  {user.role === "provider" ? (
                    <>
                      <NavLink
                        className="button button--ghost"
                        to={routePaths.providerBookings}
                      >
                        View bookings
                      </NavLink>
                      <NavLink
                        className="button button--ghost"
                        to={routePaths.providerAvailability}
                      >
                        Manage availability
                      </NavLink>
                      <NavLink
                        className="button button--ghost"
                        to={routePaths.providerVerification}
                      >
                        Verification
                      </NavLink>
                    </>
                  ) : null}
                  <button className="button button--ghost" type="button" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              </section>

              <section className="profile-panel profile-panel--compact">
                <div className="profile-panel__header">
                  <div>
                    <span className="eyebrow">Status</span>
                    <h2>Profile health</h2>
                  </div>
                </div>

                <div className="profile-health-list">
                  <article>
                    <strong>{user.phone ? "Complete" : "Needs attention"}</strong>
                    <span>{user.phone ? "Phone added" : "Phone missing"}</span>
                  </article>
                  <article>
                    <strong>{statusLabel}</strong>
                    <span>{isProvider ? "Provider status" : "Account status"}</span>
                  </article>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </section>
    </Layout>
  );
};
