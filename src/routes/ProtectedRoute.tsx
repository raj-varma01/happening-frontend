import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import {
  selectIsAuthenticated,
  selectIsInitialized,
} from "../features/auth/authSlice";
import { ROUTE_PATHS } from "../constants/route.constants";
import { LoadingState } from "../components/common/LoadingState";

export function ProtectedRoute() {
  const location = useLocation();
  const isInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  if (!isInitialized) {
    return <LoadingState message="Checking your session..." className="min-h-screen" />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTE_PATHS.AUTH.LOGIN}
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        }}
      />
    );
  }

  return <Outlet />;
}
