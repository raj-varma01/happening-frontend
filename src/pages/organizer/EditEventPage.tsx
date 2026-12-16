import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { z } from "zod";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import {
  selectAccessToken,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../../features/auth/authSlice";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { EventForm } from "../../components/events/EventForm";
import { ROUTE_PATHS } from "../../constants/route.constants";
import type { EventFormValues } from "../../features/events/event.schemas";
import {
  clearUpdateEventError,
  fetchOrganizerEvents,
  resetUpdateEventState,
  selectOrganizerEvents,
  selectOrganizerEventsAcceptedRequestId,
  selectOrganizerEventsError,
  selectOrganizerEventsStatus,
  selectUpdateEventError,
  selectUpdateEventId,
  selectUpdateEventStatus,
  updateEvent,
} from "../../features/events/eventsSlice";
import type { OrganizerEvent } from "../../features/events/event.types";
import type { EventStatus } from "../../types/common.types";
import { toEventFormValues, toUpdateEventRequest } from "../../utils/event-form.utils";

const eventIdSchema = z.string().uuid();
const retryableErrorCodes = new Set([
  "NETWORK_ERROR",
  "REQUEST_TIMEOUT",
  "INTERNAL_SERVER_ERROR",
  "RATE_LIMIT_EXCEEDED",
]);
const statusLabels: Record<EventStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};
const backLinkClasses =
  "text-sm font-medium text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2";

type ListingRequestState = "idle" | "pending" | "success" | "failed";

export function EditEventPage() {
  const { id: routeEventId } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mountedRef = useRef(true);
  const organizerEvents = useAppSelector(selectOrganizerEvents);
  const organizerEventsStatus = useAppSelector(selectOrganizerEventsStatus);
  const organizerEventsError = useAppSelector(selectOrganizerEventsError);
  const organizerEventsAcceptedRequestId = useAppSelector(
    selectOrganizerEventsAcceptedRequestId,
  );
  const currentUser = useAppSelector(selectCurrentUser);
  const accessToken = useAppSelector(selectAccessToken);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitialized = useAppSelector(selectIsInitialized);
  const updateStatus = useAppSelector(selectUpdateEventStatus);
  const updateError = useAppSelector(selectUpdateEventError);
  const updateEventId = useAppSelector(selectUpdateEventId);
  const [listingRequestState, setListingRequestState] = useState<ListingRequestState>("idle");
  const [ownershipRequestId, setOwnershipRequestId] = useState<string | null>(null);
  const [loadedEventId, setLoadedEventId] = useState<string | null>(null);
  const [ownedEvent, setOwnedEvent] = useState<OrganizerEvent | null>(null);
  const [confirmedSessionKey, setConfirmedSessionKey] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [conversionError, setConversionError] = useState<string | null>(null);
  const [noChangesMessage, setNoChangesMessage] = useState<string | null>(null);

  const normalizedEventId = routeEventId?.toLowerCase() ?? "";
  const hasValidEventId = eventIdSchema.safeParse(routeEventId).success;
  const authSessionKey = `${isInitialized}:${isAuthenticated}:${currentUser?.id ?? ""}:${accessToken ?? ""}`;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    dispatch(resetUpdateEventState());
    setConversionError(null);
    setNoChangesMessage(null);
  }, [dispatch, normalizedEventId, authSessionKey]);

  useEffect(() => {
    let active = true;
    setOwnedEvent(null);
    setLoadedEventId(null);
    setOwnershipRequestId(null);
    setConfirmedSessionKey(null);

    if (!hasValidEventId || routeEventId === undefined) {
      setListingRequestState("success");
      return () => {
        active = false;
      };
    }

    setListingRequestState("pending");
    const request = dispatch(fetchOrganizerEvents());
    setOwnershipRequestId(request.requestId);

    request.then((result) => {
      if (!active) {
        return;
      }

      const latestState = store.getState().events;
      if (
        fetchOrganizerEvents.rejected.match(result) &&
        !result.meta.aborted &&
        latestState.organizerEventsStatus === "failed"
      ) {
        setListingRequestState("failed");
      } else if (
        latestState.organizerEventsAcceptedRequestId === null &&
        latestState.organizerEventsRequestId === null
      ) {
        setListingRequestState("failed");
      }
    });

    return () => {
      active = false;
      request.abort();
    };
  }, [
    dispatch,
    hasValidEventId,
    normalizedEventId,
    retryAttempt,
    routeEventId,
    authSessionKey,
  ]);

  useEffect(() => {
    if (
      ownershipRequestId === null ||
      listingRequestState !== "pending" ||
      organizerEventsStatus !== "success" ||
      organizerEventsAcceptedRequestId === null
    ) {
      return;
    }

    // A newer accepted listing is also safe to use: it is the latest response
    // accepted by Redux for this authenticated session.
    const event = organizerEvents.find(
      (candidate) => candidate.id.toLowerCase() === normalizedEventId,
    );
    setOwnedEvent(event ? { ...event } : null);
    setLoadedEventId(normalizedEventId);
    setConfirmedSessionKey(authSessionKey);
    setListingRequestState("success");
  }, [
    authSessionKey,
    listingRequestState,
    normalizedEventId,
    organizerEvents,
    organizerEventsAcceptedRequestId,
    organizerEventsStatus,
    ownershipRequestId,
  ]);

  useEffect(() => {
    if (
      ownershipRequestId !== null &&
      listingRequestState === "pending" &&
      organizerEventsStatus === "failed" &&
      organizerEventsAcceptedRequestId === null
    ) {
      setListingRequestState("failed");
    }
  }, [
    listingRequestState,
    organizerEventsAcceptedRequestId,
    organizerEventsStatus,
    ownershipRequestId,
  ]);

  const currentEvent =
    loadedEventId === normalizedEventId &&
    ownedEvent?.id.toLowerCase() === normalizedEventId &&
    confirmedSessionKey === authSessionKey
      ? ownedEvent
      : null;
  const formDefaultValues = useMemo(
    () => (currentEvent ? toEventFormValues(currentEvent) : null),
    [currentEvent],
  );

  const handleSubmit = async (values: EventFormValues): Promise<void> => {
    if (!currentEvent) {
      return;
    }

    setConversionError(null);
    setNoChangesMessage(null);

    let updates;
    try {
      updates = toUpdateEventRequest(values, currentEvent);
    } catch {
      setConversionError("We could not prepare this update. Please review the date and timezone fields.");
      return;
    }

    if (Object.keys(updates).length === 0) {
      setNoChangesMessage("No changes to save.");
      return;
    }

    const result = await dispatch(updateEvent({ eventId: currentEvent.id, updates }));
    const acceptedRequestId = store.getState().events.updateEventAcceptedRequestId;

    if (
      mountedRef.current &&
      result.meta.requestId === acceptedRequestId &&
      updateEvent.fulfilled.match(result) &&
      store.getState().events.updateEventId === currentEvent.id
    ) {
      toast.success("Event updated successfully.");
      navigate(ROUTE_PATHS.ORGANIZER.EVENTS, { replace: true });
    }
  };

  const handleClearSubmitError = (): void => {
    setConversionError(null);
    setNoChangesMessage(null);
    if (updateError !== null && updateEventId === currentEvent?.id) {
      dispatch(clearUpdateEventError());
    }
  };

  const handleRetry = (): void => {
    if (listingRequestState !== "pending") {
      setRetryAttempt((attempt) => attempt + 1);
    }
  };

  if (!hasValidEventId) {
    return (
      <EditPageShell>
        <UnavailableEventState />
      </EditPageShell>
    );
  }

  if (
    listingRequestState === "idle" ||
    listingRequestState === "pending" ||
    confirmedSessionKey !== authSessionKey
  ) {
    return (
      <EditPageShell>
        <LoadingState message="Loading your event..." />
      </EditPageShell>
    );
  }

  if (listingRequestState === "failed") {
    const error = organizerEventsError;
    const canRetry = error === null || retryableErrorCodes.has(error.code);
    return (
      <EditPageShell>
        <ErrorState
          title="Unable to load your event"
          message={
            error?.message ??
            "Ownership confirmation was interrupted. Please try again."
          }
          onRetry={canRetry ? handleRetry : undefined}
          retryLabel="Try Again"
          isRetrying={false}
        />
      </EditPageShell>
    );
  }

  if (currentEvent === null || formDefaultValues === null) {
    return (
      <EditPageShell>
        <UnavailableEventState />
      </EditPageShell>
    );
  }

  const currentUpdateError = updateEventId === currentEvent.id ? updateError : null;
  const submitError =
    conversionError ??
    noChangesMessage ??
    (currentUpdateError
      ? `${currentUpdateError.message}${
          currentUpdateError.code === "EVENT_CAPACITY_CONFLICT"
            ? " Capacity cannot be reduced below confirmed bookings."
            : currentUpdateError.code === "EVENT_CONCURRENCY_CONFLICT"
              ? " Review the latest event data before trying again."
              : currentUpdateError.code === "NETWORK_ERROR" || currentUpdateError.code === "REQUEST_TIMEOUT"
                ? " The update may have reached the server; check My Events before resubmitting."
                : ""
        }`
      : undefined);

  return (
    <EditPageShell>
      <div className="space-y-2">
        <h1 id="edit-event-heading" className="text-3xl font-semibold text-slate-900">
          Edit Event
        </h1>
        <p className="text-slate-600">Update the details of your event.</p>
      </div>
      <p className="text-sm text-slate-600">
        Status: <span className="font-medium text-slate-900">{statusLabels[currentEvent.status]}</span>
      </p>
      <EventForm
        key={currentEvent.id}
        defaultValues={formDefaultValues}
        originalEvent={currentEvent}
        onSubmit={handleSubmit}
        isSubmitting={updateStatus === "pending" && updateEventId === currentEvent.id}
        submitError={submitError}
        submitLabel="Save Changes"
        submittingLabel="Saving..."
        onCancel={() => navigate(ROUTE_PATHS.ORGANIZER.EVENTS)}
        onClearSubmitError={handleClearSubmitError}
      />
    </EditPageShell>
  );
}

function EditPageShell({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-3xl space-y-8" aria-labelledby="edit-event-heading">
      <Link to={ROUTE_PATHS.ORGANIZER.EVENTS} className={backLinkClasses}>
        ← Back to My Events
      </Link>
      {children}
    </section>
  );
}

function UnavailableEventState() {
  return (
    <EmptyState
      title="Event unavailable"
      description="The requested event could not be found in your events."
    />
  );
}
