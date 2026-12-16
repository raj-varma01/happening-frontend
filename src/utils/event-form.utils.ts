import type {
  EventFormInput,
  EventFormValues,
} from "../features/events/event.schemas";
import type {
  CreateEventRequest,
  OrganizerEvent,
  UpdateEventRequest,
} from "../features/events/event.types";
import { resolveEventTimestamp, toLocalDateTime, toUTC } from "./date.utils";

function optionalText(value: string | null): string | null {
  const normalized = value?.trim() ?? "";
  return normalized === "" ? null : normalized;
}

function safeLocalDateTime(date: string, timeZone: string): string {
  try {
    return toLocalDateTime(date, timeZone);
  } catch {
    return "";
  }
}

function toEventTimestamps(values: EventFormValues): {
  startsAt: string;
  endsAt: string;
} {
  return {
    startsAt: toUTC(values.startsAt, values.timeZone),
    endsAt: toUTC(values.endsAt, values.timeZone),
  };
}

export function toCreateEventRequest(values: EventFormValues): CreateEventRequest {
  const timestamps = toEventTimestamps(values);

  return {
    title: values.title,
    description: values.description,
    location: values.location,
    capacity: values.capacity,
    ...timestamps,
    timeZone: values.timeZone,
  };
}

export function toEventFormValues(event: OrganizerEvent): EventFormInput {
  return {
    title: event.title,
    description: event.description ?? "",
    location: event.location ?? "",
    capacity: String(event.capacity),
    startsAt: safeLocalDateTime(event.startsAt, event.timeZone),
    endsAt: safeLocalDateTime(event.endsAt, event.timeZone),
    timeZone: event.timeZone,
  };
}

export function toUpdateEventRequest(
  values: EventFormValues,
  originalEvent: OrganizerEvent,
): UpdateEventRequest {
  const request: UpdateEventRequest = {};
  const description = optionalText(values.description);
  const location = optionalText(values.location);
  const originalDescription = optionalText(originalEvent.description);
  const originalLocation = optionalText(originalEvent.location);

  if (values.title !== originalEvent.title) request.title = values.title;
  if (description !== originalDescription) request.description = description;
  if (location !== originalLocation) request.location = location;
  if (values.capacity !== originalEvent.capacity) request.capacity = values.capacity;

  const timeZoneChanged = values.timeZone !== originalEvent.timeZone;
  const originalStartsAt = safeLocalDateTime(
    originalEvent.startsAt,
    originalEvent.timeZone,
  );
  const originalEndsAt = safeLocalDateTime(originalEvent.endsAt, originalEvent.timeZone);
  const startsAtChanged = values.startsAt !== originalStartsAt;
  const endsAtChanged = values.endsAt !== originalEndsAt;

  if (timeZoneChanged || startsAtChanged || endsAtChanged) {
    if (timeZoneChanged || startsAtChanged) {
      request.startsAt = resolveEventTimestamp(
        values.startsAt,
        values.timeZone,
        originalStartsAt,
        originalEvent.timeZone,
        originalEvent.startsAt,
      );
    }
    if (timeZoneChanged || endsAtChanged) {
      request.endsAt = resolveEventTimestamp(
        values.endsAt,
        values.timeZone,
        originalEndsAt,
        originalEvent.timeZone,
        originalEvent.endsAt,
      );
    }
    if (timeZoneChanged) request.timeZone = values.timeZone;
  }

  return request;
}
