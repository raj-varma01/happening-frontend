import { useEffect, useState } from "react";
import { CalendarDays, CircleCheck, CircleX, FilePenLine, Radio, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { Button } from "../../components/ui/Button";
import { getOrganizerEventEditPath, ROUTE_PATHS } from "../../constants/route.constants";
import { selectAccessToken, selectCurrentUser } from "../../features/auth/authSlice";
import {
  fetchOrganizerDashboard,
  selectOrganizerDashboard,
  selectOrganizerDashboardError,
  selectOrganizerDashboardStatus,
} from "../../features/dashboard/dashboardSlice";
import type { EventStatus } from "../../types/common.types";
import { formatDateTime } from "../../utils/date.utils";

const summaryCards = [
  { key: "totalOwnedEvents", label: "Total events", icon: CalendarDays },
  { key: "draftEventCount", label: "Draft events", icon: FilePenLine },
  { key: "publishedEventCount", label: "Published events", icon: Radio },
  { key: "cancelledEventCount", label: "Cancelled events", icon: CircleX },
  { key: "completedEventCount", label: "Completed events", icon: CircleCheck },
  { key: "totalConfirmedBookings", label: "Confirmed bookings", icon: Ticket },
] as const;

// Match the status badges used in My Events.
const eventStatuses: Record<EventStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  PUBLISHED: { label: "Published", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "Cancelled", className: "bg-red-100 text-red-800" },
  COMPLETED: { label: "Completed", className: "bg-blue-100 text-blue-800" },
};

const linkClasses = "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2";

function formatEventStart(startsAt: string, timeZone: string): string {
  try {
    return `${formatDateTime(startsAt, timeZone)} (${timeZone})`;
  } catch {
    return "Date unavailable";
  }
}

function getOccupancyPercentage(confirmedBookings: number, capacity: number): number | null {
  if (!Number.isFinite(capacity) || capacity <= 0 || !Number.isFinite(confirmedBookings) || confirmedBookings < 0) {
    return null;
  }

  const percentage = Math.round((confirmedBookings / capacity) * 100);
  return Number.isFinite(percentage) ? percentage : null;
}

export function OrganizerDashboardPage() {
  const dispatch = useAppDispatch();
  const dashboard = useAppSelector(selectOrganizerDashboard);
  const status = useAppSelector(selectOrganizerDashboardStatus);
  const error = useAppSelector(selectOrganizerDashboardError);
  const accessToken = useAppSelector(selectAccessToken);
  const userId = useAppSelector(selectCurrentUser)?.id;
  const [refreshAttempt, setRefreshAttempt] = useState(0);

  useEffect(() => {
    const request = dispatch(fetchOrganizerDashboard());
    return () => request.abort();
  }, [dispatch, refreshAttempt, accessToken, userId]);

  const isPending = status === "pending";
  const isInitialLoading = dashboard === null && (status === "idle" || isPending);
  const refreshDashboard = () => setRefreshAttempt((attempt) => attempt + 1);

  return (
    <section className="space-y-8" aria-labelledby="organizer-dashboard-heading">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 id="organizer-dashboard-heading" className="text-3xl font-semibold text-slate-900">
            Organizer Dashboard
          </h1>
          <p className="mt-2 text-slate-600">An overview of your events, bookings, and available capacity.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={ROUTE_PATHS.ORGANIZER.CREATE_EVENT} className={`${linkClasses} bg-blue-600 text-white hover:bg-blue-700`}>
            Create Event
          </Link>
          <Link to={ROUTE_PATHS.ORGANIZER.EVENTS} className={`${linkClasses} bg-slate-200 text-slate-900 hover:bg-slate-300`}>
            My Events
          </Link>
          <Button
            variant="secondary"
            onClick={refreshDashboard}
            disabled={isInitialLoading}
            isLoading={isPending}
            loadingText={dashboard === null ? "Loading..." : "Refreshing..."}
          >
            Refresh
          </Button>
        </div>
      </div>

      {isInitialLoading && <LoadingState message="Loading your dashboard..." />}
      {dashboard !== null && isPending && (
        <p role="status" className="text-sm text-slate-600">Refreshing your dashboard...</p>
      )}
      {status === "failed" && (
        <ErrorState
          title={dashboard === null ? "Unable to load your dashboard" : "Unable to refresh your dashboard"}
          message={`${error?.message ?? "Please try again."}${dashboard !== null ? " Showing previously loaded data." : ""}`}
          onRetry={refreshDashboard}
        />
      )}

      {dashboard !== null && (
        <>
          <dl aria-label="Event summary" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summaryCards.map(({ key, label, icon: Icon }) => (
              <div key={key} className="rounded-md border border-slate-200 bg-white p-5">
                <dt className="flex items-center gap-3 text-sm font-medium text-slate-600">
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-blue-600" />
                  {label}
                </dt>
                <dd className="mt-3 text-3xl font-semibold tabular-nums text-slate-900">{dashboard[key]}</dd>
              </div>
            ))}
          </dl>

          <p className="text-sm text-slate-600">
            Summary totals include all your events. Each table shows up to 100 events in start-date order.
          </p>

          <section className="space-y-4" aria-labelledby="upcoming-events-heading">
            <h2 id="upcoming-events-heading" className="text-xl font-semibold text-slate-900">Upcoming published events</h2>
            {dashboard.upcomingPublishedEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming published events"
                description="Publish an event with a future start date to see it here."
              />
            ) : (
              <div role="region" aria-labelledby="upcoming-events-heading" tabIndex={0} className="overflow-x-auto rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600">
                <table className="w-full min-w-[720px] table-fixed text-left text-sm text-slate-700">
                  <caption className="sr-only">Upcoming published events, limited to 100 entries</caption>
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      <th scope="col" className="w-[25%] px-4 py-3">Event</th>
                      <th scope="col" className="w-[20%] px-4 py-3">Location</th>
                      <th scope="col" className="w-[30%] px-4 py-3">Start date and time</th>
                      <th scope="col" className="px-4 py-3">Total capacity</th>
                      <th scope="col" className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dashboard.upcomingPublishedEvents.map((event) => (
                      <tr key={event.id} className="align-top">
                        <th scope="row" className="break-words px-4 py-4 font-medium text-slate-900">{event.title}</th>
                        <td className="break-words px-4 py-4">{event.location?.trim() || "Location not specified"}</td>
                        <td className="break-words px-4 py-4">{formatEventStart(event.startsAt, event.timeZone)}</td>
                        <td className="px-4 py-4 tabular-nums">{event.capacity}</td>
                        <td className="px-4 py-4">
                          <Link
                            to={getOrganizerEventEditPath(event.id)}
                            aria-label={`Edit ${event.title}`}
                            className="font-medium text-blue-700 underline-offset-2 hover:text-blue-900 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
                          >
                            Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-4" aria-labelledby="capacity-overview-heading">
            <div>
              <h2 id="capacity-overview-heading" className="text-xl font-semibold text-slate-900">Event capacity overview</h2>
              <p className="mt-1 text-sm text-slate-600">Showing {dashboard.events.length} of {dashboard.totalOwnedEvents} owned events (up to 100).</p>
            </div>
            {dashboard.events.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title="No events to display"
                description="Create your first event to start tracking bookings and capacity."
              />
            ) : (
              <div role="region" aria-labelledby="capacity-overview-heading" tabIndex={0} className="overflow-x-auto rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600">
                <table className="w-full min-w-[800px] table-fixed text-left text-sm text-slate-700">
                  <caption className="sr-only">Event capacity and confirmed bookings, limited to 100 entries</caption>
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      <th scope="col" className="w-[25%] px-4 py-3">Event</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                      <th scope="col" className="px-4 py-3">Total capacity</th>
                      <th scope="col" className="px-4 py-3">Confirmed bookings</th>
                      <th scope="col" className="px-4 py-3">Remaining capacity</th>
                      <th scope="col" className="px-4 py-3">Occupancy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dashboard.events.map((event) => {
                      const occupancy = getOccupancyPercentage(event.confirmedBookingCount, event.capacity);
                      const eventStatus = eventStatuses[event.status];

                      return (
                        <tr key={event.id} className="align-top">
                          <th scope="row" className="break-words px-4 py-4 font-medium text-slate-900">{event.title}</th>
                          <td className="px-4 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${eventStatus.className}`}>
                              {eventStatus.label}
                            </span>
                          </td>
                          <td className="px-4 py-4 tabular-nums">{event.capacity}</td>
                          <td className="px-4 py-4 tabular-nums">{event.confirmedBookingCount}</td>
                          <td className="px-4 py-4 tabular-nums">{event.remainingCapacity}</td>
                          <td className="px-4 py-4 tabular-nums">
                            {occupancy === null ? "Unavailable" : `${occupancy}%`}
                            {occupancy !== null && (
                              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, Math.max(0, occupancy))}%` }} />
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
