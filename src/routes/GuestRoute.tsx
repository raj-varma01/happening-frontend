import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../features/auth/authSlice";
import { getPostAuthRedirect } from "../utils/navigation.utils";
import { LoadingState } from "../components/common/LoadingState";

export function GuestRoute() {
  const location = useLocation();
  const isInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const currentUser = useAppSelector(selectCurrentUser);

  if (!isInitialized) {
    return <LoadingState message="Checking your session..." className="min-h-screen" />;
  }

  if (isAuthenticated && currentUser !== null) {
    return <Navigate to={getPostAuthRedirect(currentUser.role, location.state)} replace />;
  }

  return <Outlet />;
}
