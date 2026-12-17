import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, CircleX, Clock3, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { getEventDetailPath, ROUTE_PATHS } from "../../constants/route.constants";
import { selectAccessToken, selectCurrentUser } from "../../features/auth/authSlice";
import {
  fetchAttendeeDashboard,
  selectAttendeeDashboard,
  selectAttendeeDashboardError,
  selectAttendeeDashboardStatus,
} from "../../features/dashboard/dashboardSlice";
import {
  cancelBooking,
  clearCancelError,
  fetchMyBookings,
  selectCancelBookingId,
  selectCancelError,
  selectCancelStatus,
} from "../../features/bookings/bookingsSlice";
import { store } from "../../app/store";
import type {
  AttendeeDashboardBooking,
  AttendeeDashboardEvent,
} from "../../features/dashboard/dashboard.types";
import type { BookingStatus, EventStatus } from "../../types/common.types";
import { formatDateTime } from "../../utils/date.utils";

const linkClasses =
  "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2";

const eventStatuses: Record<EventStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  PUBLISHED: { label: "Published", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "Cancelled", className: "bg-red-100 text-red-800" },
  COMPLETED: { label: "Completed", className: "bg-blue-100 text-blue-800" },
};

const bookingStatuses: Record<BookingStatus, { label: string; className: string }> = {
  CONFIRMED: { label: "Booking confirmed", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "Booking cancelled", className: "bg-slate-100 text-slate-700" },
};

const summaryCards = [
  { key: "totalBookings", label: "Total bookings", icon: Ticket },
  { key: "confirmedBookingCount", label: "Confirmed bookings", icon: CheckCircle2 },
  { key: "cancelledBookingCount", label: "Cancelled bookings", icon: CircleX },
] as const;

function formatEventStart(event: AttendeeDashboardEvent): string {
  try {
    return `${formatDateTime(event.startsAt, event.timeZone)} (${event.timeZone})`;
  } catch {
    return "Date unavailable";
  }
}

function BookingCard({ booking, onCancel }: { booking: AttendeeDashboardBooking; onCancel: (bookingId: string) => void }) {
  const bookingStatus = bookingStatuses[booking.status];
  const eventStatus = eventStatuses[booking.event.status];
  const isCancelledEvent = booking.event.status === "CANCELLED";
  const isPublicEvent = booking.event.status === "PUBLISHED";

  return (
    <article className="space-y-4 rounded-md border border-slate-200 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-semibold text-slate-900">{booking.event.title}</h3>
          <p className="mt-1 break-all text-sm text-slate-500">Event ID: {booking.eventId}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${bookingStatus.className}`}>
            {bookingStatus.label}
          </span>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${eventStatus.className}`}>
            Event: {eventStatus.label}
          </span>
        </div>
      </div>

      <dl className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-500" />
          <div>
            <dt className="font-medium text-slate-700">Event start</dt>
            <dd className="mt-1">{formatEventStart(booking.event)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-500" />
          <div>
            <dt className="font-medium text-slate-700">Location</dt>
            <dd className="mt-1 break-words">{booking.event.location?.trim() || "Location not specified"}</dd>
          </div>
        </div>
      </dl>

      {isCancelledEvent && (
        <p className="text-sm font-medium text-red-700">
          This event was cancelled. The booking status above is shown separately.
        </p>
      )}

      {isPublicEvent ? (
        <Link
          to={getEventDetailPath(booking.event.id)}
          className="inline-flex text-sm font-medium text-blue-700 underline-offset-2 hover:text-blue-900 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
        >
          View Event
        </Link>
      ) : (
        <p className="text-sm text-slate-500">This event is not publicly available.</p>
      )}
      {booking.status === "CONFIRMED" && !isCancelledEvent && (
        <Button type="button" variant="danger" onClick={() => onCancel(booking.id)}>Cancel Booking</Button>
      )}
    </article>
  );
}

interface BookingSectionProps {
  heading: string;
  description: string;
  bookings: AttendeeDashboardBooking[];
  emptyTitle: string;
  emptyDescription: string;
  icon: typeof CalendarDays;
  onCancel: (bookingId: string) => void;
}

function BookingSection({
  heading,
  description,
  bookings,
  emptyTitle,
  emptyDescription,
  icon: Icon,
  onCancel,
}: BookingSectionProps) {
  const headingId = `${heading.toLowerCase().replaceAll(" ", "-")}-heading`;

  return (
    <section className="space-y-4" aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className="text-xl font-semibold text-slate-900">{heading}</h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      {bookings.length === 0 ? (
        <EmptyState icon={Icon} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={onCancel} />
          ))}
        </div>
      )}
    </section>
  );
}

export function AttendeeDashboardPage() {
  const dispatch = useAppDispatch();
  const dashboard = useAppSelector(selectAttendeeDashboard);
  const status = useAppSelector(selectAttendeeDashboardStatus);
  const error = useAppSelector(selectAttendeeDashboardError);
  const accessToken = useAppSelector(selectAccessToken);
  const userId = useAppSelector(selectCurrentUser)?.id;
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const [pendingCancellationId, setPendingCancellationId] = useState<string | null>(null);
  const cancelStatus = useAppSelector(selectCancelStatus);
  const cancelError = useAppSelector(selectCancelError);
  const cancelBookingId = useAppSelector(selectCancelBookingId);

  useEffect(() => {
    const request = dispatch(fetchAttendeeDashboard());
    return () => request.abort();
  }, [dispatch, refreshAttempt, accessToken, userId]);

  const isPending = status === "pending";
  const isInitialLoading = dashboard === null && (status === "idle" || isPending);
  const refreshDashboard = (): void => setRefreshAttempt((attempt) => attempt + 1);
  const selectedCancellation = dashboard?.upcomingConfirmedBookings.find((booking) => booking.id === pendingCancellationId);
  const isCancellingSelected = cancelStatus === "pending" && cancelBookingId === pendingCancellationId;
  const openCancellation = (bookingId: string): void => {
    if (cancelStatus === "pending") return;
    dispatch(clearCancelError());
    setPendingCancellationId(bookingId);
  };
  const closeCancellation = (): void => {
    if (!isCancellingSelected) {
      dispatch(clearCancelError());
      setPendingCancellationId(null);
    }
  };
  const confirmCancellation = async (): Promise<void> => {
    if (pendingCancellationId === null || isCancellingSelected) return;
    const result = await dispatch(cancelBooking(pendingCancellationId));
    const state = store.getState().bookings;
    if (cancelBooking.fulfilled.match(result) && state.cancelBookingId === pendingCancellationId && state.cancelAcceptedRequestId === result.meta.requestId) {
      setPendingCancellationId(null);
      void dispatch(fetchAttendeeDashboard());
      void dispatch(fetchMyBookings());
      toast.success("Booking cancelled successfully.");
    }
  };

  return (
    <section className="space-y-8" aria-labelledby="attendee-dashboard-heading">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 id="attendee-dashboard-heading" className="text-3xl font-semibold text-slate-900">
            Attendee Dashboard
          </h1>
          <p className="mt-2 text-slate-600">An overview of your event bookings and booking history.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={ROUTE_PATHS.PUBLIC.EVENTS} className={`${linkClasses} bg-blue-600 text-white hover:bg-blue-700`}>
            Browse Events
          </Link>
          <Link to={ROUTE_PATHS.ATTENDEE.BOOKINGS} className={`${linkClasses} bg-slate-200 text-slate-900 hover:bg-slate-300`}>
            My Bookings
          </Link>
          <Button
            type="button"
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
          <dl aria-label="Booking summary" className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
            Each booking section shows up to 100 records in the backend-provided order.
          </p>

          <BookingSection
            heading="Upcoming Bookings"
            description="Confirmed bookings for events that have not started yet."
            bookings={dashboard.upcomingConfirmedBookings}
            onCancel={openCancellation}
            emptyTitle="No upcoming bookings"
            emptyDescription="Your upcoming confirmed bookings will appear here."
            icon={CalendarDays}
          />
          <BookingSection
            heading="Past Bookings"
            description="Confirmed bookings for events that have already started."
            bookings={dashboard.pastConfirmedBookings}
            onCancel={openCancellation}
            emptyTitle="No past bookings"
            emptyDescription="Your past confirmed bookings will appear here."
            icon={Clock3}
          />
          <BookingSection
            heading="Cancelled Bookings"
            description="Your cancelled booking history."
            bookings={dashboard.cancelledBookingHistory}
            onCancel={openCancellation}
            emptyTitle="No cancelled bookings"
            emptyDescription="Cancelled booking history will appear here."
            icon={CircleX}
          />
          <ConfirmDialog
            isOpen={selectedCancellation !== undefined}
            title="Cancel booking?"
            description="Your booking will be retained in booking history with cancelled status."
            confirmLabel="Cancel Booking"
            cancelLabel="Keep Booking"
            variant="danger"
            isSubmitting={isCancellingSelected}
            submittingLabel="Cancelling..."
            error={cancelBookingId === pendingCancellationId ? cancelError?.message : null}
            onConfirm={confirmCancellation}
            onCancel={closeCancellation}
          />
        </>
      )}
    </section>
  );
}
