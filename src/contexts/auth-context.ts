import { createContext } from "react";
import type { AuthResponse, AuthUser } from "@/services/auth.service";
import { getActiveTenantId, getAuthUser, isAuthenticated } from "@/utils/auth";

export type AuthContextValue = {
  user: AuthUser | null;
  authenticated: boolean;
  isAuthenticated: boolean;
  activeTenantId: number | null;
  saveSession: (response: AuthResponse) => void;
  logout: () => void;
  refreshSession: () => void;
};

export type AuthState = {
  user: AuthUser | null;
  authenticated: boolean;
  activeTenantId: number | null;
};

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export const readAuthState = (): AuthState => {
  const authenticated = isAuthenticated();

  return {
    authenticated,
    user: authenticated ? getAuthUser() : null,
    activeTenantId: authenticated ? getActiveTenantId() : null,
  };
};
