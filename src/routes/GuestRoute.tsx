import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { getDashboardPath } from "../constants/route.constants";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../features/auth/authSlice";

export function GuestRoute() {
  const isInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const currentUser = useAppSelector(selectCurrentUser);

  if (!isInitialized) {
    return (
      <p className="min-h-screen p-8 text-lg font-medium">
        Checking your session...
      </p>
    );
  }

  if (isAuthenticated && currentUser !== null) {
    return <Navigate to={getDashboardPath(currentUser.role)} replace />;
  }

  return <Outlet />;
}
