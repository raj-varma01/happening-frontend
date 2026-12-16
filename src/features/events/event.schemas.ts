import { z } from "zod";
import type { OrganizerEvent } from "./event.types";
import {
  isValidTimeZone,
  resolveEventTimestamp,
  toLocalDateTime,
  toUTC,
} from "../../utils/date.utils";

const DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_INPUT_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

const dateFilter = z.string().refine(
  (value) => value === "" || isValidCalendarDate(value),
  { error: "Enter a valid calendar date" },
);

export const publicEventFilterSchema = z
  .object({
    location: z
      .string()
      .trim()
      .max(255, { error: "Location must be at most 255 characters" }),
    fromDate: dateFilter,
    toDate: dateFilter,
  })
  .superRefine((values, context) => {
    if (values.fromDate && values.toDate && values.fromDate > values.toDate) {
      context.addIssue({
        code: "custom",
        path: ["toDate"],
        message: "End date must be on or after the start date",
      });
    }
  });

export type PublicEventFilterValues = z.infer<typeof publicEventFilterSchema>;

export const MAX_EVENT_CAPACITY = 2_147_483_647;

const eventLocalDateTime = z
  .string({ error: "Date and time are required" })
  .min(1, { error: "Date and time are required" });

const eventCapacity = z
  .string({ error: "Capacity is required" })
  .trim()
  .min(1, { error: "Capacity is required" })
  .regex(/^\d+$/, { error: "Capacity must be a whole number" })
  .transform(Number)
  .refine(Number.isFinite, { error: "Capacity must be a finite number" })
  .refine(Number.isInteger, { error: "Capacity must be a whole number" })
  .refine((value) => value > 0, { error: "Capacity must be greater than zero" })
  .refine((value) => value <= MAX_EVENT_CAPACITY, {
    error: "Capacity must be between 1 and 2,147,483,647",
  });

const eventFormBaseSchema = z
  .object({
    title: z
      .string({ error: "Title is required" })
      .trim()
      .min(1, { error: "Title is required" })
      .max(200, { error: "Title must be at most 200 characters" }),
    description: z
      .string({ error: "Description must be text" })
      .trim()
      .transform((value) => (value === "" ? null : value)),
    location: z
      .string({ error: "Location must be text" })
      .trim()
      .max(255, { error: "Location must be at most 255 characters" })
      .transform((value) => (value === "" ? null : value)),
    capacity: eventCapacity,
    startsAt: eventLocalDateTime,
    endsAt: eventLocalDateTime,
    timeZone: z
      .string({ error: "Timezone is required" })
      .trim()
      .min(1, { error: "Timezone is required" })
      .max(64, { error: "Timezone must be at most 64 characters" })
      .refine(isValidTimeZone, { error: "Enter a valid IANA timezone" }),
  })
  .strict();

type EventFormBaseValues = z.output<typeof eventFormBaseSchema>;

function safeOriginalLocalDateTime(timestamp: string, timeZone: string): string {
  try {
    return toLocalDateTime(timestamp, timeZone);
  } catch {
    return "";
  }
}

function addDateIssue(
  context: z.RefinementCtx,
  field: "startsAt" | "endsAt",
  error: unknown,
): void {
  context.addIssue({
    code: "custom",
    path: [field],
    message:
      error instanceof RangeError && error.message.includes("Ambiguous")
        ? "Choose a time that is not ambiguous during the timezone transition"
        : "Enter a valid local date and time",
  });
}

function validateEffectiveEventDates(
  values: EventFormBaseValues,
  context: z.RefinementCtx,
  originalEvent?: OrganizerEvent,
): void {
  let startsAt: string;
  let endsAt: string;

  try {
    startsAt = originalEvent
      ? resolveEventTimestamp(
          values.startsAt,
          values.timeZone,
          safeOriginalLocalDateTime(originalEvent.startsAt, originalEvent.timeZone),
          originalEvent.timeZone,
          originalEvent.startsAt,
        )
      : toUTC(values.startsAt, values.timeZone);
  } catch (error: unknown) {
    addDateIssue(context, "startsAt", error);
    return;
  }

  try {
    endsAt = originalEvent
      ? resolveEventTimestamp(
          values.endsAt,
          values.timeZone,
          safeOriginalLocalDateTime(originalEvent.endsAt, originalEvent.timeZone),
          originalEvent.timeZone,
          originalEvent.endsAt,
        )
      : toUTC(values.endsAt, values.timeZone);
  } catch (error: unknown) {
    addDateIssue(context, "endsAt", error);
    return;
  }

  if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
    context.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "End date and time must be after the start date and time",
    });
  }
}

export const eventFormSchema = eventFormBaseSchema.superRefine((values, context) =>
  validateEffectiveEventDates(values, context),
);

export function createEventEditSchema(originalEvent: OrganizerEvent) {
  return eventFormBaseSchema.superRefine((values, context) =>
    validateEffectiveEventDates(values, context, originalEvent),
  );
}

export type EventFormInput = z.input<typeof eventFormSchema>;
export type EventFormValues = z.output<typeof eventFormSchema>;
