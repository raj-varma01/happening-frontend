import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Users, ArrowLeft } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import {
  fetchPublicEventDetail,
  publishEvent,
  cancelEvent,
  deleteEvent,
  selectSelectedEvent,
  selectSelectedEventError,
  selectSelectedEventId,
  selectSelectedEventStatus,
  selectPublishEventStatus,
  selectCancelEventStatus,
  selectDeleteEventStatus,
  selectPublishEventError,
  selectCancelEventError,
  selectDeleteEventError,
} from "../../features/events/eventsSlice";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../../features/auth/authSlice";
import {
  createBooking,
  resetCreateBookingState,
  selectBookings,
  selectCreateError,
  selectCreateEventId,
  selectCreateStatus,
} from "../../features/bookings/bookingsSlice";
import {
  getEventDetailPath,
  ROUTE_PATHS,
} from "../../constants/route.constants";
import type { EventStatus } from "../../types/common.types";
import { getPostAuthNavigationState } from "../../utils/navigation.utils";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { getOrganizerEventEditPath } from "../../constants/route.constants";

const retryableErrorCodes = new Set([
  "NETWORK_ERROR",
  "REQUEST_TIMEOUT",
  "INTERNAL_SERVER_ERROR",
]);
const MAX_TIMER_DELAY_MS = 2_147_483_647;
const browseEventsLinkClass =
  "inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";

function eventIdsMatch(
  firstId: string | null | undefined,
  secondId: string | undefined,
): boolean {
  return (
    firstId !== null &&
    firstId !== undefined &&
    secondId !== undefined &&
    firstId.toLowerCase() === secondId.toLowerCase()
  );
}

function formatEventDateTime(date: string): string {
  try {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(parsedDate);
  } catch {
    return "Date unavailable";
  }
}

function getEventStatusLabel(status: EventStatus): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "PUBLISHED":
      return "Published";
    case "CANCELLED":
      return "Cancelled";
    case "COMPLETED":
      return "Completed";
    default: {
      const exhaustiveStatus: never = status;
      return exhaustiveStatus;
    }
  }
}

function getBookingErrorMessage(code: string, fallbackMessage: string): string {
  switch (code) {
    case "EVENT_CAPACITY_FULL":
      return "This event is fully booked.";
    case "BOOKING_ALREADY_CONFIRMED":
      return "You already have a confirmed booking for this event.";
    case "EVENT_ALREADY_STARTED":
      return "This event has already started.";
    case "EVENT_NOT_BOOKABLE":
      return "This event is no longer available for booking.";
    case "EVENT_NOT_FOUND":
      return "This event is unavailable.";
    case "NETWORK_ERROR":
    case "REQUEST_TIMEOUT":
      return "The booking could not be confirmed. Check My Bookings before trying again.";
    default:
      return fallbackMessage;
  }
}

export function EventDetailPage() {
  const { id: eventId } = useParams<{ id: string }>();
  const location = useLocation();
  const isFromOrganizerDashboard =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    location.state.from === "organizer-dashboard";
  const isFromOrganizerEvents =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    location.state.from === "organizer-events";
  const isFromAttendeeDashboard =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    location.state.from === "attendee-dashboard";
  const backPath = isFromOrganizerDashboard
    ? ROUTE_PATHS.ORGANIZER.DASHBOARD
    : isFromOrganizerEvents
      ? ROUTE_PATHS.ORGANIZER.EVENTS
      : isFromAttendeeDashboard
        ? ROUTE_PATHS.ATTENDEE.DASHBOARD
        : ROUTE_PATHS.PUBLIC.EVENTS;
  const backLabel = isFromOrganizerDashboard
    ? "Back to Dashboard"
    : isFromOrganizerEvents
      ? "Back to My Events"
      : isFromAttendeeDashboard
        ? "Back to Dashboard"
        : "Back to Events";
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const handleBack = (): void => {
    navigate(-1);
  };
  const selectedEvent = useAppSelector(selectSelectedEvent);
  const selectedEventStatus = useAppSelector(selectSelectedEventStatus);
  const selectedEventError = useAppSelector(selectSelectedEventError);
  const selectedEventId = useAppSelector(selectSelectedEventId);
  const isAuthInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const currentUser = useAppSelector(selectCurrentUser);
  const bookings = useAppSelector(selectBookings);
  const createBookingStatus = useAppSelector(selectCreateStatus);
  const createBookingError = useAppSelector(selectCreateError);
  const createBookingEventId = useAppSelector(selectCreateEventId);
  const publishStatus = useAppSelector(selectPublishEventStatus);
  const cancelStatus = useAppSelector(selectCancelEventStatus);
  const deleteStatus = useAppSelector(selectDeleteEventStatus);
  const publishError = useAppSelector(selectPublishEventError);
  const cancelError = useAppSelector(selectCancelEventError);
  const deleteError = useAppSelector(selectDeleteEventError);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [activeRequestKey, setActiveRequestKey] = useState<string | null>(null);
  const [bookingNow, setBookingNow] = useState(() => Date.now());
  const [organizerAction, setOrganizerAction] = useState<"publish" | "cancel" | "delete" | null>(null);
  const [organizerActionError, setOrganizerActionError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(resetCreateBookingState());
  }, [dispatch, eventId]);

  const requestKey =
    eventId === undefined ? null : `${eventId}:${retryAttempt}`;

  useEffect(() => {
    if (eventId === undefined) {
      setActiveRequestKey(null);
      return;
    }

    const nextRequestKey = `${eventId}:${retryAttempt}`;
    setActiveRequestKey(nextRequestKey);
    const request = dispatch(fetchPublicEventDetail(eventId));

    return () => {
      request.abort();
    };
  }, [dispatch, eventId, retryAttempt]);

  const isCurrentRequest =
    requestKey !== null &&
    activeRequestKey === requestKey &&
    eventIdsMatch(selectedEventId, eventId);
  const isLoading =
    eventId !== undefined &&
    (!isCurrentRequest ||
      selectedEventStatus === "idle" ||
      selectedEventStatus === "pending");
  const isFailed = isCurrentRequest && selectedEventStatus === "failed";
  const isSuccessful =
    isCurrentRequest &&
    selectedEventStatus === "success" &&
    selectedEvent !== null &&
    eventIdsMatch(selectedEvent.id, eventId);
  const selectedEventStartsAt = selectedEvent?.startsAt;

  useEffect(() => {
    if (!isSuccessful || selectedEventStartsAt === undefined) {
      return;
    }

    const startsAt = Date.parse(selectedEventStartsAt);
    if (!Number.isFinite(startsAt)) {
      setBookingNow(Date.now());
      return;
    }

    let timeoutId: number | undefined;
    const refreshBookingTime = (): void => {
      setBookingNow(Date.now());
      const remaining = startsAt - Date.now();
      if (remaining > 0) {
        timeoutId = window.setTimeout(
          refreshBookingTime,
          Math.min(remaining, MAX_TIMER_DELAY_MS),
        );
      }
    };

    refreshBookingTime();

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [isSuccessful, selectedEventStartsAt]);

  const startsAt = selectedEvent === null ? Number.NaN : Date.parse(selectedEvent.startsAt);
  const hasValidStartTime = Number.isFinite(startsAt);
  const hasEventStarted = hasValidStartTime && startsAt <= bookingNow;
  const isBookable =
    isSuccessful &&
    selectedEvent !== null &&
    selectedEvent.status === "PUBLISHED" &&
    hasValidStartTime &&
    startsAt > bookingNow;
  const isSoldOut = selectedEvent?.remainingCapacity === 0;
  const canBookEvent = isBookable && !isSoldOut;
  const confirmedBooking =
    selectedEvent !== null &&
    bookings.some(
      (booking) =>
        booking.status === "CONFIRMED" &&
        eventIdsMatch(booking.eventId, selectedEvent.id),
    );
  const isBookingPending =
    createBookingStatus === "pending" &&
    eventIdsMatch(createBookingEventId, eventId);
  const isBookingSuccess =
    createBookingStatus === "success" &&
    eventIdsMatch(createBookingEventId, eventId) &&
    confirmedBooking;
  const bookingError =
    eventIdsMatch(createBookingEventId, eventId) ? createBookingError : null;
  const postAuthNavigationState =
    eventId === undefined
      ? undefined
      : getPostAuthNavigationState({
        from: {
          pathname: getEventDetailPath(eventId),
          search: location.search,
          hash: location.hash,
        },
      });
  const currentErrorCode = selectedEventError?.code;
  const isInvalidLink =
    eventId === undefined ||
    (isFailed && currentErrorCode === "VALIDATION_ERROR");
  const isUnavailable = isFailed && currentErrorCode === "EVENT_NOT_FOUND";
  const isRateLimited = isFailed && currentErrorCode === "RATE_LIMIT_EXCEEDED";
  const canRetry =
    isFailed &&
    selectedEventError !== null &&
    (retryableErrorCodes.has(selectedEventError.code) || isRateLimited);
  const safeFailureMessage =
    selectedEventError !== null &&
      (retryableErrorCodes.has(selectedEventError.code) || isRateLimited)
      ? selectedEventError.message
      : "Unable to load this event right now. Please try again later.";

  const handleRetry = (): void => {
    if (selectedEventStatus === "pending") {
      return;
    }

    setRetryAttempt((attempt) => attempt + 1);
  };

  const handleBookEvent = async (): Promise<void> => {
    if (
      eventId === undefined ||
      !canBookEvent ||
      !isAuthInitialized ||
      !isAuthenticated ||
      currentUser?.role !== "ATTENDEE" ||
      isBookingPending ||
      confirmedBooking
    ) {
      return;
    }

    const result = await dispatch(createBooking(eventId));
    if (
      createBooking.fulfilled.match(result) &&
      store.getState().bookings.createAcceptedRequestId === result.meta.requestId
    ) {
      void dispatch(fetchPublicEventDetail(eventId));
      toast.success("Booking confirmed successfully.");
    }
  };

  const isOrganizerOwner = currentUser?.role === "ORGANIZER" && selectedEvent?.organizerId === currentUser.id;
  const organizerActionPending = organizerAction === "publish"
    ? publishStatus === "pending"
    : organizerAction === "cancel"
      ? cancelStatus === "pending"
      : organizerAction === "delete" && deleteStatus === "pending";
  const organizerActionErrorMessage = organizerAction === "publish"
    ? publishError?.message
    : organizerAction === "cancel"
      ? cancelError?.message
      : deleteError?.message;
  const handleOrganizerAction = async (): Promise<void> => {
    if (!isOrganizerOwner || eventId === undefined || organizerAction === null) return;
    const result = organizerAction === "publish"
      ? await dispatch(publishEvent(eventId))
      : organizerAction === "cancel"
        ? await dispatch(cancelEvent(eventId))
        : await dispatch(deleteEvent(eventId));
    if (result.meta.requestStatus === "fulfilled") {
      toast.success(organizerAction === "publish" ? "Event published successfully." : organizerAction === "cancel" ? "Event cancelled successfully." : "Event deleted successfully.");
      setOrganizerAction(null);
      setOrganizerActionError(null);
      if (organizerAction === "delete") navigate(backPath);
      else void dispatch(fetchPublicEventDetail(eventId));
    } else if (result.meta.requestStatus === "rejected") {
      setOrganizerActionError(organizerActionErrorMessage ?? "The event could not be updated.");
    }
  };

  return (
    <section className="space-y-8">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-blue-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {backLabel}
      </button>

      {isInvalidLink && (
        <EmptyState
          title="Invalid event link"
          description="The event link is invalid. Please browse the available events."
        >
          <button type="button" onClick={handleBack} className={browseEventsLinkClass}>
            {backLabel}
          </button>
        </EmptyState>
      )}

      {isLoading && <LoadingState message="Loading event details..." />}

      {isUnavailable && (
        <EmptyState
          title="Event unavailable"
          description="This event could not be found or is no longer publicly available."
        >
          <button type="button" onClick={handleBack} className={browseEventsLinkClass}>
            {backLabel}
          </button>
        </EmptyState>
      )}

      {isRateLimited && (
        <ErrorState
          title="Too many requests"
          message="Please wait briefly before trying again."
          onRetry={handleRetry}
          retryLabel="Try Again"
        />
      )}

      {isFailed && !isInvalidLink && !isUnavailable && !isRateLimited && (
        <ErrorState
          title="Unable to load event"
          message={safeFailureMessage}
          onRetry={canRetry ? handleRetry : undefined}
          retryLabel="Try Again"
        />
      )}

      {isSuccessful && (
        <article className="space-y-5 rounded-md border border-slate-200 bg-white p-6">
          <header className="space-y-3">
            <h1 className="break-words text-3xl font-semibold text-slate-900">
              {selectedEvent.title}
            </h1>
            <span className="inline-flex w-fit rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              {getEventStatusLabel(selectedEvent.status)}
            </span>
          </header>

          <dl className="grid min-w-0 grid-cols-1 gap-5 text-sm text-slate-600 sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Starts
              </dt>
              <dd className="mt-1 break-words">
                {formatEventDateTime(selectedEvent.startsAt)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <Users aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Availability
              </dt>
              <dd className="mt-1 break-words">
                {isSoldOut ? "Sold out" : `${selectedEvent.remainingCapacity} / ${selectedEvent.capacity}`}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <Clock aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Ends
              </dt>
              <dd className="mt-1 break-words">
                {formatEventDateTime(selectedEvent.endsAt)}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <Clock aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Timezone
              </dt>
              <dd className="mt-1 break-words">
                {selectedEvent.timeZone.trim() || "Timezone unavailable"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <MapPin aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Location
              </dt>
              <dd className="mt-1 break-words">
                {selectedEvent.location?.trim() || "Location not specified"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-2 font-medium text-slate-700">
                <Users aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                Total capacity
              </dt>
              <dd className="mt-1 break-words">
                {selectedEvent.capacity} {selectedEvent.capacity === 1 ? "Attendee" : "Attendees"}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="about-event-heading" className="border-t border-slate-200 pt-5">
            <h2 id="about-event-heading" className="text-xl font-semibold text-slate-900">
              About this event
            </h2>
            <p className="mt-3 break-words whitespace-pre-wrap leading-7 text-slate-700">
              {selectedEvent.description?.trim()
                ? selectedEvent.description
                : "No description provided."}
            </p>
          </section>

          {isOrganizerOwner && (
            <section aria-labelledby="organizer-actions-heading" className="border-t border-slate-200 pt-5">
              <h2 id="organizer-actions-heading" className="text-xl font-semibold text-slate-900">Manage event</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link to={getOrganizerEventEditPath(selectedEvent.id)} className="inline-flex rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Edit Event
                </Link>
                {selectedEvent.status === "DRAFT" && <Button type="button" onClick={() => { setOrganizerActionError(null); setOrganizerAction("publish"); }}>Publish Event</Button>}
                {selectedEvent.status === "PUBLISHED" && <Button type="button" variant="danger" onClick={() => { setOrganizerActionError(null); setOrganizerAction("cancel"); }}>Cancel Event</Button>}
                <Button type="button" variant="danger" onClick={() => { setOrganizerActionError(null); setOrganizerAction("delete"); }}>Delete Event</Button>
              </div>
            </section>
          )}

          {currentUser?.role !== "ORGANIZER" && (
            <section
              aria-labelledby="book-event-heading"
              className="border-t border-slate-200 pt-5"
            >
            <h2 id="book-event-heading" className="text-xl font-semibold text-slate-900">
              Book this event
            </h2>

            {isSoldOut && (
              <div className="mt-3 space-y-1 text-sm text-red-700">
                <h3 className="font-medium">Sold out</h3>
                <p>This event has no remaining places.</p>
              </div>
            )}

            {!isBookable && !isSoldOut && (
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <h3 className="font-medium text-slate-800">
                  {hasEventStarted ? "Booking closed" : "Booking unavailable"}
                </h3>
                <p>
                  {hasEventStarted
                    ? "This event has already started and is no longer accepting bookings."
                    : "This event is not currently accepting bookings."}
                </p>
              </div>
            )}

            {isBookable && !isAuthInitialized && (
              <p className="mt-3 text-sm text-slate-600">Checking your session...</p>
            )}

            {canBookEvent && isAuthInitialized && !isAuthenticated && (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-slate-600">
                </p>
                <Link
                  to={ROUTE_PATHS.AUTH.LOGIN}
                  state={postAuthNavigationState}
                  className="inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  Login to Book
                </Link>
              </div>
            )}

            {canBookEvent &&
              isAuthInitialized &&
              isAuthenticated &&
              currentUser?.role === "ATTENDEE" && (
                <div className="mt-3 space-y-3">
                  {isBookingSuccess ? (
                    <div className="space-y-3" role="status">
                      <p className="font-medium text-emerald-700">
                        Booking confirmed successfully.
                      </p>
                      <Link
                        to={ROUTE_PATHS.ATTENDEE.BOOKINGS}
                        className={browseEventsLinkClass}
                      >
                        My Bookings
                      </Link>
                    </div>
                  ) : confirmedBooking ? (
                    <div className="space-y-3">
                      <p className="font-medium text-emerald-700">Already Booked</p>
                      <p className="text-sm text-slate-600">
                        Your booking for this event is confirmed.
                      </p>
                      <Link
                        to={ROUTE_PATHS.ATTENDEE.BOOKINGS}
                        className={browseEventsLinkClass}
                      >
                        My Bookings
                      </Link>
                    </div>
                  ) : (
                    <>
                      <Button
                        type="button"
                        onClick={handleBookEvent}
                        isLoading={isBookingPending}
                        loadingText="Booking..."
                        disabled={isBookingPending}
                        aria-describedby="booking-feedback"
                      >
                        Book Event
                      </Button>
                      {bookingError !== null && (
                        <p id="booking-feedback" role="alert" className="text-sm text-red-700">
                          {getBookingErrorMessage(bookingError.code, bookingError.message)}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

            </section>
          )}
        </article>
      )}
      <ConfirmDialog
        isOpen={organizerAction !== null}
        title={organizerAction === "publish" ? "Publish event?" : organizerAction === "cancel" ? "Cancel event?" : "Delete event permanently?"}
        description={organizerAction === "publish" ? "This event will become publicly visible." : organizerAction === "cancel" ? "This event will no longer be available for booking." : "This event will be permanently deleted."}
        confirmLabel={organizerAction === "publish" ? "Publish Event" : organizerAction === "cancel" ? "Cancel Event" : "Delete Event"}
        cancelLabel="Go Back"
        variant={organizerAction === "publish" ? "primary" : "danger"}
        isSubmitting={organizerActionPending}
        submittingLabel={organizerAction === "publish" ? "Publishing..." : organizerAction === "cancel" ? "Cancelling..." : "Deleting..."}
        error={organizerActionError ?? organizerActionErrorMessage ?? null}
        onConfirm={handleOrganizerAction}
        onCancel={() => { if (!organizerActionPending) { setOrganizerAction(null); setOrganizerActionError(null); } }}
      />
    </section>
  );
}
