import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/useAuth";
import { routePaths } from "@/routes/routePaths";
import type { AuthUserRole } from "@/services/auth.service";

type RoleRouteProps = {
  allowedRoles: AuthUserRole[];
  children: ReactNode;
};

export const RoleRoute = ({ allowedRoles, children }: RoleRouteProps) => {
  const { authenticated, user } = useAuth();

  if (!authenticated || !user) {
    return <Navigate replace to={routePaths.login} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate replace to={routePaths.home} />;
  }

  return <>{children}</>;
};
