import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ROUTE_PATHS, getEventDetailPath } from "../../constants/route.constants";
import {
  cancelBooking,
  clearCancelError,
  fetchMyBookings,
  resetCancelBookingState,
  selectBookings,
  selectCancelBookingId,
  selectCancelError,
  selectCancelStatus,
  selectListingError,
  selectListingStatus,
} from "../../features/bookings/bookingsSlice";
import type { Booking } from "../../features/bookings/booking.types";
import { formatDateTime } from "../../utils/date.utils";

const pageLinkClass =
  "inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";
const retryableListingErrors = new Set([
  "NETWORK_ERROR",
  "REQUEST_TIMEOUT",
  "INTERNAL_SERVER_ERROR",
]);

function formatBookingDate(date: string): string {
  try {
    return formatDateTime(date, "UTC");
  } catch {
    return "Date unavailable";
  }
}

function getCancellationErrorMessage(code: string, message: string): string {
  if (code === "BOOKING_NOT_FOUND") return "This booking is no longer available to cancel.";
  if (code === "UNAUTHORIZED") return "Your session is no longer valid. Please sign in again.";
  if (code === "FORBIDDEN") return "You are not authorized to cancel this booking.";
  if (code === "NETWORK_ERROR" || code === "REQUEST_TIMEOUT") {
    return "The cancellation could not be confirmed. Refresh My Bookings before trying again.";
  }
  return message;
}

function BookingCard({
  booking,
  onCancel,
}: {
  booking: Booking;
  onCancel: (bookingId: string) => void;
}) {
  const isCancelled = booking.status === "CANCELLED";

  return (
    <article className="space-y-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="break-all text-lg font-semibold text-slate-900">
            Event {booking.eventId}
          </h2>
          <p className="mt-1 text-sm text-slate-600">Event ID: {booking.eventId}</p>
        </div>
        <span
          className={`inline-flex w-fit rounded-full border px-3 py-1 text-sm font-medium ${
            isCancelled
              ? "border-slate-300 bg-slate-100 text-slate-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {isCancelled ? "Booking cancelled" : "Booking confirmed"}
        </span>
      </div>

      <dl className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
        <div>
          <dt className="font-medium text-slate-700">Booked on</dt>
          <dd className="mt-1">{formatBookingDate(booking.createdAt)} UTC</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-700">Last updated</dt>
          <dd className="mt-1">{formatBookingDate(booking.updatedAt)} UTC</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        <Link
          to={getEventDetailPath(booking.eventId)}
          className="text-sm font-medium text-blue-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          View Event
        </Link>
        {!isCancelled && (
          <Button type="button" variant="danger" onClick={() => onCancel(booking.id)}>
            Cancel Booking
          </Button>
        )}
      </div>
    </article>
  );
}

export function AttendeeBookingsPage() {
  const dispatch = useAppDispatch();
  const bookings = useAppSelector(selectBookings);
  const listingStatus = useAppSelector(selectListingStatus);
  const listingError = useAppSelector(selectListingError);
  const cancelStatus = useAppSelector(selectCancelStatus);
  const cancelError = useAppSelector(selectCancelError);
  const cancelBookingId = useAppSelector(selectCancelBookingId);
  const [pendingCancellationId, setPendingCancellationId] = useState<string | null>(null);

  useEffect(() => {
    const request = dispatch(fetchMyBookings());
    return () => request.abort();
  }, [dispatch]);

  useEffect(() => {
    return () => {
      dispatch(resetCancelBookingState());
    };
  }, [dispatch]);

  const isListingPending = listingStatus === "pending";
  const hasBookings = bookings.length > 0;
  const isInitialLoading = isListingPending && !hasBookings;
  const isRefreshing = isListingPending && hasBookings;
  const isEmpty = listingStatus === "success" && !hasBookings;
  const isListingRetryable =
    listingError !== null && retryableListingErrors.has(listingError.code);
  const selectedCancellation = bookings.find(
    (booking) => booking.id === pendingCancellationId,
  );
  const isCancellingSelected =
    cancelStatus === "pending" && cancelBookingId === pendingCancellationId;
  const cancellationError =
    cancelBookingId === pendingCancellationId ? cancelError : null;

  const refreshBookings = (): void => {
    if (!isListingPending) void dispatch(fetchMyBookings());
  };

  const openCancellation = (bookingId: string): void => {
    if (cancelStatus === "pending") return;
    dispatch(clearCancelError());
    setPendingCancellationId(bookingId);
  };

  const closeCancellation = (): void => {
    if (isCancellingSelected) return;
    dispatch(clearCancelError());
    setPendingCancellationId(null);
  };

  const confirmCancellation = async (): Promise<void> => {
    if (pendingCancellationId === null || isCancellingSelected) return;

    const result = await dispatch(cancelBooking(pendingCancellationId));
    const state = store.getState().bookings;
    const accepted =
      cancelBooking.fulfilled.match(result) &&
      state.cancelAcceptedRequestId === result.meta.requestId &&
      state.cancelBookingId === pendingCancellationId;

    if (accepted) {
      setPendingCancellationId(null);
      toast.success("Booking cancelled successfully.");
    }
  };

  return (
    <section className="space-y-8" aria-labelledby="my-bookings-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 id="my-bookings-heading" className="text-3xl font-semibold text-slate-900">
            My Bookings
          </h1>
          <p className="mt-2 text-slate-600">
            Review your confirmed bookings and booking history.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to={ROUTE_PATHS.PUBLIC.EVENTS} className={pageLinkClass}>
            Browse Events
          </Link>
          <Button
            type="button"
            variant="secondary"
            onClick={refreshBookings}
            isLoading={isRefreshing}
            loadingText="Refreshing..."
            disabled={isListingPending}
          >
            Refresh
          </Button>
        </div>
      </div>

      {isInitialLoading && <LoadingState message="Loading your bookings..." />}

      {listingError !== null && !hasBookings && (
        <ErrorState
          title="Unable to load bookings"
          message={listingError.message}
          onRetry={isListingRetryable ? refreshBookings : undefined}
          retryLabel="Try Again"
          isRetrying={isListingPending}
        />
      )}

      {listingError !== null && hasBookings && (
        <ErrorState
          title="Bookings could not be refreshed"
          message={listingError.message}
          onRetry={isListingRetryable ? refreshBookings : undefined}
          retryLabel="Try Again"
          isRetrying={isListingPending}
        />
      )}

      {isEmpty && (
        <EmptyState
          title="No bookings yet"
          description="Browse published events to make your first booking."
        >
          <Link to={ROUTE_PATHS.PUBLIC.EVENTS} className={pageLinkClass}>
            Browse Events
          </Link>
        </EmptyState>
      )}

      {hasBookings && (
        <div className="grid gap-4" aria-label="Booking history">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={openCancellation} />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={selectedCancellation !== undefined}
        title="Cancel booking?"
        description="Your booking will be retained in booking history with cancelled status. You may be able to rebook this event if the backend allows it."
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Booking"
        variant="danger"
        isSubmitting={isCancellingSelected}
        submittingLabel="Cancelling..."
        error={
          cancellationError === null
            ? null
            : getCancellationErrorMessage(cancellationError.code, cancellationError.message)
        }
        onConfirm={confirmCancellation}
        onCancel={closeCancellation}
      />
    </section>
  );
}
