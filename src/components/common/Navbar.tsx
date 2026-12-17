import {
  Link,
  NavLink,
  useNavigate,
  type NavLinkRenderProps,
} from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getDashboardPath, ROUTE_PATHS } from "../../constants/route.constants";
import {
  logout,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../../features/auth/authSlice";

const navLinkClassName = ({ isActive }: NavLinkRenderProps): string =>
  [
    isActive ? "text-blue-700" : "text-slate-600 hover:text-blue-700",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2",
  ].join(" ");

export function Navbar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const currentUser = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitialized = useAppSelector(selectIsInitialized);

  const handleLogout = (): void => {
    dispatch(logout());
    toast.success("Logged out successfully");
    navigate(ROUTE_PATHS.AUTH.LOGIN, { replace: true, state: null });
  };

  const showAuthenticatedNavigation =
    isInitialized && isAuthenticated && currentUser !== null;
  const showPublicEventsNavigation =
    !showAuthenticatedNavigation || currentUser.role !== "ORGANIZER";
  const siteTitlePath = showAuthenticatedNavigation && currentUser !== null
    ? getDashboardPath(currentUser.role)
    : ROUTE_PATHS.PUBLIC.HOME;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          to={siteTitlePath}
          className="text-lg font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Event Management
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
        >
          {showPublicEventsNavigation && (
            <NavLink
              to={ROUTE_PATHS.PUBLIC.EVENTS}
              className={navLinkClassName}
            >
              Events
            </NavLink>
          )}

          {showAuthenticatedNavigation && currentUser.role === "ORGANIZER" && (
            <>
              <NavLink
                to={getDashboardPath(currentUser.role)}
                className={navLinkClassName}
              >
                Dashboard
              </NavLink>
              <NavLink
                to={ROUTE_PATHS.ORGANIZER.EVENTS}
                className={navLinkClassName}
              >
                My Events
              </NavLink>
            </>
          )}

          {showAuthenticatedNavigation && currentUser.role === "ATTENDEE" && (
            <>
              <NavLink
                to={getDashboardPath(currentUser.role)}
                className={navLinkClassName}
              >
                Dashboard
              </NavLink>
              <NavLink
                to={ROUTE_PATHS.ATTENDEE.BOOKINGS}
                className={navLinkClassName}
              >
                My Bookings
              </NavLink>
            </>
          )}
        </nav>

        {isInitialized && !showAuthenticatedNavigation && (
          <nav
            aria-label="Account navigation"
            className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
          >
            <NavLink to={ROUTE_PATHS.AUTH.LOGIN} className={navLinkClassName}>
              Login
            </NavLink>
            <NavLink
              to={ROUTE_PATHS.AUTH.REGISTER}
              className={navLinkClassName}
            >
              Register
            </NavLink>
          </nav>
        )}

        {showAuthenticatedNavigation && (
          <div className="ml-auto flex flex-wrap items-center gap-4 text-sm">
            <span className="text-slate-700">{currentUser.name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md text-slate-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              aria-label="Log out"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
