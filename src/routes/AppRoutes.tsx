import { Route, Routes } from "react-router-dom";
import { ROUTE_PATHS } from "../constants/route.constants";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { AttendeeBookingsPage } from "../pages/attendee/AttendeeBookingsPage";
import { AttendeeDashboardPage } from "../pages/attendee/AttendeeDashboardPage";
import { ForbiddenPage } from "../pages/error/ForbiddenPage";
import { NotFoundPage } from "../pages/error/NotFoundPage";
import { CreateEventPage } from "../pages/organizer/CreateEventPage";
import { EditEventPage } from "../pages/organizer/EditEventPage";
import { OrganizerDashboardPage } from "../pages/organizer/OrganizerDashboardPage";
import { OrganizerEventsPage } from "../pages/organizer/OrganizerEventsPage";
import { EventDetailPage } from "../pages/public/EventDetailPage";
import { EventsPage } from "../pages/public/EventsPage";
import { HomePage } from "../pages/public/HomePage";
import { AuthLayout } from "../layouts/AuthLayout";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { PublicLayout } from "../layouts/PublicLayout";
import { GuestRoute } from "./GuestRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path={ROUTE_PATHS.PUBLIC.HOME} element={<HomePage />} />
        <Route path={ROUTE_PATHS.PUBLIC.EVENTS} element={<EventsPage />} />
        <Route
          path={ROUTE_PATHS.PUBLIC.EVENT_DETAIL}
          element={<EventDetailPage />}
        />
        <Route
          path={ROUTE_PATHS.ERROR.FORBIDDEN}
          element={<ForbiddenPage />}
        />
        <Route path={ROUTE_PATHS.ERROR.NOT_FOUND} element={<NotFoundPage />} />
      </Route>
      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTE_PATHS.AUTH.LOGIN} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.AUTH.REGISTER} element={<RegisterPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route element={<RoleRoute allowedRoles={["ORGANIZER"]} />}>
            <Route
              path={ROUTE_PATHS.ORGANIZER.DASHBOARD}
              element={<OrganizerDashboardPage />}
            />
            <Route
              path={ROUTE_PATHS.ORGANIZER.EVENTS}
              element={<OrganizerEventsPage />}
            />
            <Route
              path={ROUTE_PATHS.ORGANIZER.CREATE_EVENT}
              element={<CreateEventPage />}
            />
            <Route
              path={ROUTE_PATHS.ORGANIZER.EDIT_EVENT}
              element={<EditEventPage />}
            />
          </Route>
          <Route element={<RoleRoute allowedRoles={["ATTENDEE"]} />}>
            <Route
              path={ROUTE_PATHS.ATTENDEE.DASHBOARD}
              element={<AttendeeDashboardPage />}
            />
            <Route
              path={ROUTE_PATHS.ATTENDEE.BOOKINGS}
              element={<AttendeeBookingsPage />}
            />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
