import { BookingOverview } from "@/components/common/BookingOverview";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { ProviderHomeLayout } from "@/layouts/ProviderHomeLayout";
import { routePaths } from "@/routes/routePaths";
import {
  getProviderProfile,
  getProviderSetupDraft,
  type ProviderProfileResponse,
} from "@/services/provider.service";
import { getAuthUser } from "@/utils/auth";

export const ProviderHomePage = () => {
  const user = getAuthUser();
  const displayName = user?.fullName || "Provider";
  const [providerProfile, setProviderProfile] = useState<ProviderProfileResponse | null>(
    null,
  );
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const setupDraft = getProviderSetupDraft();
  const setupComplete =
    profileLoaded && !profileError
      ? Boolean(providerProfile?.individualDetails || providerProfile?.companyDetails)
      : Boolean(setupDraft?.isSetupComplete);

  useEffect(() => {
    let isMounted = true;

    const loadProviderProfile = async () => {
      try {
        const profile = await getProviderProfile();

        if (isMounted) {
          setProviderProfile(profile);
        }
      } catch {
        if (isMounted) {
          setProfileError(true);
        }
      } finally {
        if (isMounted) {
          setProfileLoaded(true);
        }
      }
    };

    void loadProviderProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <ProviderHomeLayout>
      <div className="container desk">
        <header className="desk__header">
          <h1>
            Welcome back, <em>{displayName}.</em>
          </h1>
          <NavLink className="button" to={routePaths.providerBookings}>
            Review bookings <span aria-hidden="true">→</span>
          </NavLink>
        </header>
        <div className="desk__columns">
          <BookingOverview role="provider" />
          <aside className="desk__tools">
            <h2>Provider setup</h2>
            <p role="status">
              {!profileLoaded
                ? "Checking your profile…"
                : profileError
                  ? "Couldn’t check your setup. Open it to review your details."
                  : setupComplete
                    ? "Your profile is set up."
                    : "Complete your profile to offer services."}
            </p>
            <NavLink className="button" to={routePaths.providerSetup}>
              {profileError || !profileLoaded || setupComplete
                ? "Review setup"
                : "Start setup"}
            </NavLink>
            <NavLink to={routePaths.providerAvailability}>Set availability</NavLink>
            <NavLink to={routePaths.providerServices}>My services</NavLink>
            <NavLink to={routePaths.profile}>My profile</NavLink>
          </aside>
        </div>
      </div>
    </ProviderHomeLayout>
  );
};
