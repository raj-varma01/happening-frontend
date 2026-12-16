import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { OrganizerEventsTable } from "../../components/events/OrganizerEventsTable";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { selectAccessToken, selectCurrentUser, selectIsAuthenticated, selectIsInitialized } from "../../features/auth/authSlice";
import {
  cancelEvent,
  clearCancelEventError,
  clearDeleteEventError,
  clearPublishEventError,
  deleteEvent,
  fetchOrganizerEvents,
  publishEvent,
  resetCancelEventState,
  resetDeleteEventState,
  resetPublishEventState,
  selectCancelEventError,
  selectCancelEventId,
  selectCancelEventStatus,
  selectDeleteEventError,
  selectDeleteEventId,
  selectDeleteEventStatus,
  selectOrganizerEvents,
  selectOrganizerEventsError,
  selectOrganizerEventsHasLoaded,
  selectOrganizerEventsStatus,
  selectPublishEventError,
  selectPublishEventId,
  selectPublishEventStatus,
  selectUpdateEventId,
  selectUpdateEventStatus,
} from "../../features/events/eventsSlice";
import { ROUTE_PATHS } from "../../constants/route.constants";
import { isTokenExpired } from "../../utils/token.utils";

const retryableErrorCodes = new Set(["NETWORK_ERROR", "REQUEST_TIMEOUT", "INTERNAL_SERVER_ERROR", "RATE_LIMIT_EXCEEDED"]);
const createEventLinkClasses = "inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2";

type OrganizerEventAction = "publish" | "cancel" | "delete";
type PendingConfirmation = { action: OrganizerEventAction; eventId: string };
type MutationReconciliation = {
  action: OrganizerEventAction;
  eventId: string;
  sessionKey: string;
  requestId: string | null;
  status: "required" | "pending" | "failed";
};

const ambiguousMutationMessage = "The request could not be confirmed. The action may already have completed. Refresh My Events before trying again.";

export function OrganizerEventsPage() {
  const dispatch = useAppDispatch();
  const events = useAppSelector(selectOrganizerEvents);
  const status = useAppSelector(selectOrganizerEventsStatus);
  const error = useAppSelector(selectOrganizerEventsError);
  const hasLoaded = useAppSelector(selectOrganizerEventsHasLoaded);
  const publishStatus = useAppSelector(selectPublishEventStatus);
  const publishError = useAppSelector(selectPublishEventError);
  const publishEventId = useAppSelector(selectPublishEventId);
  const cancelStatus = useAppSelector(selectCancelEventStatus);
  const cancelError = useAppSelector(selectCancelEventError);
  const cancelEventId = useAppSelector(selectCancelEventId);
  const deleteStatus = useAppSelector(selectDeleteEventStatus);
  const deleteError = useAppSelector(selectDeleteEventError);
  const deleteEventId = useAppSelector(selectDeleteEventId);
  const updateStatus = useAppSelector(selectUpdateEventStatus);
  const updateEventId = useAppSelector(selectUpdateEventId);
  const isInitialized = useAppSelector(selectIsInitialized);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const accessToken = useAppSelector(selectAccessToken);
  const currentUser = useAppSelector(selectCurrentUser);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [reconciliation, setReconciliation] = useState<MutationReconciliation | null>(null);
  const mountedRef = useRef(true);
  const reconciliationRequestRef = useRef<string | null>(null);
  const mutationRequestRef = useRef<{ action: OrganizerEventAction; eventId: string; requestId: string; sessionKey: string } | null>(null);

  const sessionIsValid = isInitialized && isAuthenticated && accessToken !== null && !isTokenExpired(accessToken) && currentUser?.role === "ORGANIZER";
  const sessionKey = sessionIsValid && currentUser !== null && accessToken !== null ? `${currentUser.id}:${accessToken}` : null;
  const activeReconciliation = reconciliation !== null && reconciliation.sessionKey === sessionKey ? reconciliation : null;
  const isCurrentSession = (expectedSessionKey: string): boolean => {
    const auth = store.getState().auth;
    return auth.isInitialized && auth.accessToken !== null && auth.user !== null && `${auth.user.id}:${auth.accessToken}` === expectedSessionKey;
  };

  useEffect(() => {
    mountedRef.current = true;
    dispatch(resetPublishEventState());
    dispatch(resetCancelEventState());
    dispatch(resetDeleteEventState());
    return () => {
      mountedRef.current = false;
      dispatch(resetPublishEventState());
      dispatch(resetCancelEventState());
      dispatch(resetDeleteEventState());
      setPendingConfirmation(null);
      setReconciliation(null);
    };
  }, [dispatch]);

  useEffect(() => {
    const request = dispatch(fetchOrganizerEvents());
    return () => request.abort();
  }, [dispatch, retryAttempt, sessionKey]);

  useEffect(() => {
    if (!sessionIsValid) {
      setPendingConfirmation(null);
      setConfirmationError(null);
      setReconciliation(null);
      reconciliationRequestRef.current = null;
      mutationRequestRef.current = null;
    }
  }, [sessionIsValid, sessionKey]);

  useEffect(() => {
    if (reconciliation !== null && reconciliation.sessionKey !== sessionKey) {
      setReconciliation(null);
      reconciliationRequestRef.current = null;
    }
  }, [reconciliation, sessionKey]);

  const hasEvents = events.length > 0;
  const isPending = status === "pending";
  const isInitialLoading = !hasLoaded && (status === "idle" || isPending);
  const isRefreshing = hasLoaded && isPending;
  const isFailed = status === "failed";
  const isEmpty = hasLoaded && status !== "failed" && events.length === 0;
  const shouldDisplayEvents = hasLoaded && hasEvents && (status === "idle" || isPending || isFailed || status === "success");
  const canRetry = error !== null && retryableErrorCodes.has(error.code);
  const eventCount = `${events.length} ${events.length === 1 ? "event" : "events"}`;

  const getMutationError = (action: OrganizerEventAction, eventId: string): string | null => {
    if (activeReconciliation?.action === action && activeReconciliation.eventId === eventId) {
      return ambiguousMutationMessage;
    }
    const mutationError = action === "publish" && publishEventId === eventId ? publishError : action === "cancel" && cancelEventId === eventId ? cancelError : action === "delete" && deleteEventId === eventId ? deleteError : null;
    if (mutationError === null) return null;
    if (mutationError.code === "EVENT_DELETE_CONFLICT") return "This event cannot be deleted because it has booking history. You can cancel the event instead if it is not already cancelled.";
    if (mutationError.code === "NETWORK_ERROR" || mutationError.code === "REQUEST_TIMEOUT") {
      const actionName = action === "publish" ? "Publication" : action === "cancel" ? "Cancellation" : "Deletion";
      return `${mutationError.message} ${actionName} may have reached the server; check My Events before trying again.`;
    }
    if (mutationError.code === "EVENT_STATUS_CONFLICT" || mutationError.code === "EVENT_CONCURRENCY_CONFLICT") return `${mutationError.message} Refresh My Events before trying this action again.`;
    return mutationError.message;
  };

  const clearActionError = (action: OrganizerEventAction): void => {
    if (action === "publish") dispatch(clearPublishEventError());
    if (action === "cancel") dispatch(clearCancelEventError());
    if (action === "delete") dispatch(clearDeleteEventError());
  };

  const isConflictingMutationPending = (action: OrganizerEventAction, eventId: string): boolean =>
    (activeReconciliation?.eventId === eventId) ||
    (action !== "publish" && publishStatus === "pending" && publishEventId === eventId) ||
    (action !== "cancel" && cancelStatus === "pending" && cancelEventId === eventId) ||
    (action !== "delete" && deleteStatus === "pending" && deleteEventId === eventId) ||
    (updateStatus === "pending" && updateEventId === eventId);

  const isActionEligible = (action: OrganizerEventAction, eventStatus: string): boolean =>
    action === "publish" ? eventStatus === "DRAFT" : action === "cancel" ? eventStatus !== "CANCELLED" : true;

  const requestActionConfirmation = (action: OrganizerEventAction, eventId: string): void => {
    const event = events.find((candidate) => candidate.id === eventId);
    if (event === undefined || !sessionIsValid) return;
    if (activeReconciliation?.eventId === eventId) {
      setConfirmationError(ambiguousMutationMessage);
      setPendingConfirmation({ action, eventId });
      return;
    }
    if (isConflictingMutationPending(action, eventId) || !isActionEligible(action, event.status)) return;
    clearActionError(action);
    setConfirmationError(null);
    setPendingConfirmation({ action, eventId });
  };

  const handleDismissConfirmation = (): void => {
    if (pendingConfirmation === null) return;
    const { action } = pendingConfirmation;
    if ((action === "publish" && publishStatus === "pending") || (action === "cancel" && cancelStatus === "pending") || (action === "delete" && deleteStatus === "pending")) return;
    clearActionError(action);
    setConfirmationError(null);
    setPendingConfirmation(null);
  };

  const handleConfirmAction = async (): Promise<void> => {
    if (pendingConfirmation === null || !sessionIsValid) {
      setConfirmationError("Your session is no longer valid. Please sign in again.");
      return;
    }
    const { action, eventId } = pendingConfirmation;
    if (activeReconciliation?.eventId === eventId) {
      setConfirmationError(ambiguousMutationMessage);
      return;
    }
    const event = events.find((candidate) => candidate.id === eventId);
    if (event === undefined) {
      setConfirmationError("This event is no longer available in your events.");
      return;
    }
    if (!isActionEligible(action, event.status)) {
      setConfirmationError("This event changed and is no longer eligible for that action.");
      return;
    }
    if (isConflictingMutationPending(action, eventId)) {
      setConfirmationError("Another update is already in progress for this event.");
      return;
    }

    const request = action === "publish" ? dispatch(publishEvent(eventId)) : action === "cancel" ? dispatch(cancelEvent(eventId)) : dispatch(deleteEvent(eventId));
    mutationRequestRef.current = { action, eventId, requestId: request.requestId, sessionKey: sessionKey ?? "" };
    const result = await request;
    if (!mountedRef.current || sessionKey === null || !isCurrentSession(sessionKey)) return;
    if (mutationRequestRef.current?.requestId !== result.meta.requestId || mutationRequestRef.current.sessionKey !== sessionKey) return;
    const state = store.getState().events;
    const accepted = action === "publish"
      ? publishEvent.fulfilled.match(result) && state.publishEventAcceptedRequestId === result.meta.requestId && state.publishEventId === eventId
      : action === "cancel"
        ? cancelEvent.fulfilled.match(result) && state.cancelEventAcceptedRequestId === result.meta.requestId && state.cancelEventId === eventId
        : deleteEvent.fulfilled.match(result) && state.deleteEventAcceptedRequestId === result.meta.requestId && state.deleteEventId === eventId;
    if (accepted) {
      mutationRequestRef.current = null;
      setPendingConfirmation(null);
      setConfirmationError(null);
      toast.success(action === "publish" ? "Event published successfully." : action === "cancel" ? "Event cancelled successfully." : "Event deleted successfully.");
      return;
    }

    if (result.meta.requestStatus !== "rejected") {
      mutationRequestRef.current = null;
      return;
    }
    if (result.meta.aborted || result.meta.condition) {
      mutationRequestRef.current = null;
      return;
    }

    const mutationStateError = action === "publish" ? state.publishEventError : action === "cancel" ? state.cancelEventError : state.deleteEventError;
    const mutationError = result.payload && typeof result.payload === "object" && "code" in result.payload && typeof result.payload.code === "string" ? result.payload.code : mutationStateError?.code;
    if (mutationError === "NETWORK_ERROR" || mutationError === "REQUEST_TIMEOUT") {
      mutationRequestRef.current = null;
      setReconciliation({ action, eventId, sessionKey: sessionKey ?? "", requestId: null, status: "required" });
      setConfirmationError(ambiguousMutationMessage);
    }
  };

  const reconcileMutation = async (): Promise<void> => {
    if (activeReconciliation === null || !sessionIsValid || reconciliationRequestRef.current !== null) return;
    const request = dispatch(fetchOrganizerEvents());
    reconciliationRequestRef.current = request.requestId;
    setReconciliation((current) => current && current.sessionKey === sessionKey ? { ...current, requestId: request.requestId, status: "pending" } : current);
    const result = await request;
    if (!mountedRef.current || sessionKey === null || !isCurrentSession(sessionKey) || reconciliationRequestRef.current !== result.meta.requestId) return;
    reconciliationRequestRef.current = null;
    const state = store.getState().events;
    const accepted = fetchOrganizerEvents.fulfilled.match(result) && state.organizerEventsAcceptedRequestId === result.meta.requestId;
    if (!accepted) {
      if (!fetchOrganizerEvents.rejected.match(result) || !result.meta.aborted) {
        setReconciliation((current) => current && current.sessionKey === sessionKey ? { ...current, requestId: null, status: "failed" } : current);
        setConfirmationError("My Events could not be refreshed. Refresh again before trying this action.");
      } else {
        setReconciliation((current) => current && current.sessionKey === sessionKey ? { ...current, requestId: null, status: "required" } : current);
      }
      return;
    }

    const reconciledEvent = state.organizerEvents.find((event) => event.id.toLowerCase() === activeReconciliation.eventId.toLowerCase());
    const action = activeReconciliation.action;
    const completed = action === "publish" && reconciledEvent?.status === "PUBLISHED"
      ? "The event is now published."
      : action === "cancel" && reconciledEvent?.status === "CANCELLED"
        ? "The event is now cancelled."
        : action === "delete" && reconciledEvent === undefined
          ? "The event is no longer in your event list."
          : null;
    if (!isCurrentSession(sessionKey)) return;
    setReconciliation(null);
    if (completed !== null) {
      setPendingConfirmation(null);
      setConfirmationError(null);
      toast(completed);
      return;
    }
    if (reconciledEvent !== undefined && !isActionEligible(action, reconciledEvent.status)) {
      setPendingConfirmation(null);
      setConfirmationError(null);
      toast("The event is no longer eligible for this action.");
      return;
    }
    setConfirmationError("The latest event state was checked. Confirm the action again only if it is still appropriate.");
  };

  const pendingEvent = pendingConfirmation ? events.find((event) => event.id === pendingConfirmation.eventId) : undefined;
  const action = pendingConfirmation?.action;
  const eventId = pendingConfirmation?.eventId;
  const dialogSubmitting = action === "publish" ? publishStatus === "pending" && publishEventId === eventId : action === "cancel" ? cancelStatus === "pending" && cancelEventId === eventId : action === "delete" && deleteStatus === "pending" && deleteEventId === eventId;
  const dialogContent = action === "publish"
    ? { title: "Publish event?", description: `“${pendingEvent?.title ?? "This event"}” will become publicly visible and eligible attendees can book it.`, confirmLabel: "Publish Event", submittingLabel: "Publishing...", variant: "primary" as const }
    : action === "cancel"
      ? { title: "Cancel event?", description: `“${pendingEvent?.title ?? "This event"}” will no longer be publicly available for booking, while existing booking history is preserved.`, confirmLabel: "Cancel Event", submittingLabel: "Cancelling...", variant: "danger" as const }
      : { title: "Delete event permanently?", description: `“${pendingEvent?.title ?? "This event"}” will be permanently deleted. Events with booking history cannot be deleted.`, confirmLabel: "Delete Event", submittingLabel: "Deleting...", variant: "danger" as const };

  return (
    <section className="space-y-8" aria-labelledby="organizer-events-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div><h1 id="organizer-events-heading" className="text-3xl font-semibold text-slate-900">My Events</h1><p className="mt-2 text-slate-600">Create and manage your events.</p></div>
        <Link to={ROUTE_PATHS.ORGANIZER.CREATE_EVENT} className={createEventLinkClasses}>Create Event</Link>
      </div>
      {activeReconciliation !== null && pendingConfirmation === null && (
        <div className="flex flex-col gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between" role="status" aria-live="polite">
          <p className="text-sm text-amber-900">Refresh My Events before trying this action again.</p>
          <Button type="button" variant="secondary" isLoading={activeReconciliation.status === "pending"} loadingText="Refreshing..." disabled={activeReconciliation.status === "pending"} onClick={() => void reconcileMutation()}>
            Refresh My Events
          </Button>
        </div>
      )}
      {isInitialLoading && <LoadingState message="Loading your events..." />}
      {isRefreshing && <p role="status" aria-live="polite" className="text-sm text-slate-600">Refreshing your events...</p>}
      {isFailed && !hasLoaded && <ErrorState title="Unable to load your events" message={error?.message ?? "Unable to load your events. Please try again."} onRetry={canRetry ? () => setRetryAttempt((attempt) => attempt + 1) : undefined} retryLabel="Try Again" isRetrying={isPending} />}
      {isFailed && hasLoaded && <ErrorState title="Unable to refresh your events" message={error?.message ?? "Unable to refresh your events. Please try again."} onRetry={canRetry ? () => setRetryAttempt((attempt) => attempt + 1) : undefined} retryLabel="Try Again" isRetrying={isPending} />}
      {shouldDisplayEvents && <div className="space-y-3"><p className="text-sm text-slate-600" aria-live="polite">{eventCount}</p><OrganizerEventsTable
        events={events}
        onPublish={(eventId) => requestActionConfirmation("publish", eventId)}
        publishingEventId={publishEventId}
        isPublishing={publishStatus === "pending"}
        isPublishDisabled={(updateStatus === "pending" && updateEventId !== null) || cancelStatus === "pending" || deleteStatus === "pending"}
        onCancel={(eventId) => requestActionConfirmation("cancel", eventId)}
        cancellingEventId={cancelEventId}
        isCancelling={cancelStatus === "pending"}
        isCancelDisabled={(updateStatus === "pending" && updateEventId !== null) || publishStatus === "pending" || deleteStatus === "pending"}
        onDelete={(eventId) => requestActionConfirmation("delete", eventId)}
        deletingEventId={deleteEventId}
        isDeleting={deleteStatus === "pending"}
        isDeleteDisabled={(updateStatus === "pending" && updateEventId !== null) || publishStatus === "pending" || cancelStatus === "pending"}
        blockedEventId={activeReconciliation?.eventId ?? null}
      /></div>}
      {isEmpty && <EmptyState icon={CalendarDays} title="No events yet" description="Create your first event to start managing and publishing events."><Link to={ROUTE_PATHS.ORGANIZER.CREATE_EVENT} className={createEventLinkClasses}>Create Event</Link></EmptyState>}
      <ConfirmDialog
        isOpen={pendingConfirmation !== null}
        title={dialogContent.title}
        description={dialogContent.description}
        confirmLabel={dialogContent.confirmLabel}
        cancelLabel="Go Back"
        variant={dialogContent.variant}
        isSubmitting={dialogSubmitting}
        submittingLabel={dialogContent.submittingLabel}
        error={confirmationError ?? (pendingConfirmation && pendingEvent ? getMutationError(pendingConfirmation.action, pendingEvent.id) : null)}
        confirmDisabled={activeReconciliation !== null}
        reconciliationLabel="Refresh My Events"
        isReconciling={activeReconciliation?.status === "pending"}
        onReconcile={activeReconciliation !== null ? reconcileMutation : undefined}
        onConfirm={handleConfirmAction}
        onCancel={handleDismissConfirmation}
      />
    </section>
  );
}
