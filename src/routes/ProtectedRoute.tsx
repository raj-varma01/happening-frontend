import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import {
  selectIsAuthenticated,
  selectIsInitialized,
} from "../features/auth/authSlice";
import { ROUTE_PATHS } from "../constants/route.constants";

export function ProtectedRoute() {
  const location = useLocation();
  const isInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  if (!isInitialized) {
    return (
      <p className="min-h-screen p-8 text-lg font-medium">
        Checking your session...
      </p>
    );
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
