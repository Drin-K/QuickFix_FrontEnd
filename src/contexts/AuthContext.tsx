import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import type { AuthResponse } from "@/services/auth.service";
import {
  AUTH_SESSION_CHANGED_EVENT,
  clearAuthSession,
  saveAuthSession,
} from "@/utils/auth";
import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
  readAuthState,
} from "./auth-context";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [authState, setAuthState] = useState<AuthState>(() => readAuthState());

  const refreshSession = useCallback(() => {
    setAuthState(readAuthState());
  }, []);

  const saveSession = useCallback(
    (response: AuthResponse) => {
      saveAuthSession(response);
      refreshSession();
    },
    [refreshSession],
  );

  const logout = useCallback(() => {
    clearAuthSession();
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, refreshSession);
    window.addEventListener("storage", refreshSession);

    return () => {
      window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, refreshSession);
      window.removeEventListener("storage", refreshSession);
    };
  }, [refreshSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: authState.user,
      authenticated: authState.authenticated,
      isAuthenticated: authState.authenticated,
      activeTenantId: authState.activeTenantId,
      saveSession,
      logout,
      refreshSession,
    }),
    [authState, logout, refreshSession, saveSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
