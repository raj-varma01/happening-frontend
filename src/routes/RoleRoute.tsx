import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { ROUTE_PATHS } from "../constants/route.constants";
import { selectCurrentUser } from "../features/auth/authSlice";
import type { UserRole } from "../types/common.types";

interface RoleRouteProps {
  allowedRoles: readonly UserRole[];
}

export function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const currentUser = useAppSelector(selectCurrentUser);

  if (currentUser === null) {
    return <Navigate to={ROUTE_PATHS.AUTH.LOGIN} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to={ROUTE_PATHS.ERROR.FORBIDDEN} replace />;
  }

  return <Outlet />;
}
