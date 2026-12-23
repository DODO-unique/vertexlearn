import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { paths } from "./paths";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user)
    return (
      <Navigate
        to={paths.login}
        replace
        state={{ from: location.pathname }}
      />
    );
  return <>{children}</>;
}

export function RequireRole({
  role,
  children,
}: {
  role: string;
  children: ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to={paths.login} replace />;
  if (!user.roles.includes(role))
    return <Navigate to={paths.catalog} replace />;
  return <>{children}</>;
}
