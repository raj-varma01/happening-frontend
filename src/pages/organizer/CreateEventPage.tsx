import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { EventForm } from "../../components/events/EventForm";
import { ROUTE_PATHS } from "../../constants/route.constants";
import {
  clearCreateEventError,
  createEvent,
  resetCreateEventState,
  selectCreateEventError,
  selectCreateEventStatus,
} from "../../features/events/eventsSlice";
import type { EventFormInput, EventFormValues } from "../../features/events/event.schemas";
import { isValidTimeZone } from "../../utils/date.utils";
import { toCreateEventRequest } from "../../utils/event-form.utils";

function getBrowserTimeZone(): string {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(timeZone) ? timeZone : "UTC";
  } catch {
    return "UTC";
  }
}

const defaultEventFormValues: EventFormInput = {
  title: "",
  description: "",
  location: "",
  capacity: "",
  startsAt: "",
  endsAt: "",
  timeZone: getBrowserTimeZone(),
};

const backLinkClasses =
  "text-sm font-medium text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2";

export function CreateEventPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const createStatus = useAppSelector(selectCreateEventStatus);
  const createError = useAppSelector(selectCreateEventError);
  const [conversionError, setConversionError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    dispatch(resetCreateEventState());

    return () => {
      mountedRef.current = false;
      dispatch(resetCreateEventState());
    };
  }, [dispatch]);

  const handleSubmit = async (values: EventFormValues): Promise<void> => {
    setConversionError(null);

    let request;
    try {
      request = toCreateEventRequest(values);
    } catch {
      setConversionError("We could not prepare this event. Please review the date and timezone fields.");
      return;
    }

    const result = await dispatch(createEvent(request));

    if (
      mountedRef.current &&
      createEvent.fulfilled.match(result) &&
      store.getState().events.createEventAcceptedRequestId === result.meta.requestId
    ) {
      toast.success("Event created successfully.");
      navigate(ROUTE_PATHS.ORGANIZER.EVENTS, { replace: true });
    }
  };

  const handleClearSubmitError = (): void => {
    setConversionError(null);
    if (createError !== null) {
      dispatch(clearCreateEventError());
    }
  };

  const isSubmitting = createStatus === "pending";
  const submitError =
    conversionError ??
    (createError
      ? `${createError.message}${
          createError.code === "NETWORK_ERROR" || createError.code === "REQUEST_TIMEOUT"
            ? " Creation may have completed on the server; check My Events before submitting again."
            : ""
        }`
      : undefined);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-8" aria-labelledby="create-event-heading">
      <div className="space-y-3">
        <Link to={ROUTE_PATHS.ORGANIZER.EVENTS} className={backLinkClasses}>
          ← Back to My Events
        </Link>
        <div className="space-y-2">
          <h1 id="create-event-heading" className="text-3xl font-semibold text-slate-900">
            Create Event
          </h1>
          <p className="text-slate-600">Enter your event details to create a draft.</p>
        </div>
      </div>

      <EventForm
        defaultValues={defaultEventFormValues}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitError={submitError}
        submitLabel="Create Event"
        submittingLabel="Creating..."
        onCancel={() => navigate(ROUTE_PATHS.ORGANIZER.EVENTS)}
        onClearSubmitError={handleClearSubmitError}
      />
    </section>
  );
}
