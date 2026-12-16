import { Link } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { getDashboardPath, ROUTE_PATHS } from "../../constants/route.constants";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../../features/auth/authSlice";

export function ForbiddenPage() {
  const currentUser = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitialized = useAppSelector(selectIsInitialized);
  const showAuthenticatedAction =
    isInitialized && isAuthenticated && currentUser !== null;

  return (
    <div className="flex min-h-[50vh] items-center justify-center py-12">
      <section className="w-full max-w-xl text-center">
        <p className="text-6xl font-bold tracking-tight text-blue-700">403</p>
        <h1 className="mt-4 text-3xl font-semibold text-slate-900">
          Access Denied
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          You do not have permission to access this page.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {isInitialized && (
            <Link
              to={
                showAuthenticatedAction
                  ? getDashboardPath(currentUser.role)
                  : ROUTE_PATHS.AUTH.LOGIN
              }
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {showAuthenticatedAction ? "Go to Dashboard" : "Go to Login"}
            </Link>
          )}
          <Link
            to={ROUTE_PATHS.PUBLIC.HOME}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Back to Home
          </Link>
        </div>
      </section>
    </div>
  );
}
