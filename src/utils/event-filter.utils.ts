import type { PublicEventQuery } from "../features/events/event.types";
import {
  publicEventFilterSchema,
  type PublicEventFilterValues,
} from "../features/events/event.schemas";

const SUPPORTED_URL_FILTERS = ["location", "from", "to"] as const;

export type PublicEventFilterField = "location" | "fromDate" | "toDate";

export interface PublicEventFilterValidation {
  values: PublicEventFilterValues;
  discardedFields: PublicEventFilterField[];
}

const emptyFilters = (): PublicEventFilterValues => ({
  location: "",
  fromDate: "",
  toDate: "",
});

export function readPublicEventFilters(
  searchParams: URLSearchParams,
): PublicEventFilterValues {
  return {
    location: searchParams.get("location") ?? "",
    fromDate: searchParams.get("from") ?? "",
    toDate: searchParams.get("to") ?? "",
  };
}

export function validatePublicEventFilters(
  parsedFilters: PublicEventFilterValues,
): PublicEventFilterValidation {
  const values = emptyFilters();
  const discardedFields: PublicEventFilterField[] = [];

  const locationResult = publicEventFilterSchema.safeParse({
    location: parsedFilters.location,
    fromDate: "",
    toDate: "",
  });
  if (locationResult.success) {
    values.location = locationResult.data.location;
  } else if (parsedFilters.location.trim()) {
    discardedFields.push("location");
  }

  const fromDateResult = publicEventFilterSchema.safeParse({
    location: "",
    fromDate: parsedFilters.fromDate,
    toDate: "",
  });
  if (fromDateResult.success) {
    values.fromDate = fromDateResult.data.fromDate;
  } else if (parsedFilters.fromDate) {
    discardedFields.push("fromDate");
  }

  const toDateResult = publicEventFilterSchema.safeParse({
    location: "",
    fromDate: "",
    toDate: parsedFilters.toDate,
  });
  if (toDateResult.success) {
    values.toDate = toDateResult.data.toDate;
  } else if (parsedFilters.toDate) {
    discardedFields.push("toDate");
  }

  const rangeResult = publicEventFilterSchema.safeParse(values);
  if (!rangeResult.success && values.fromDate && values.toDate) {
    values.toDate = "";
    discardedFields.push("toDate");
  }

  return {
    values,
    discardedFields: [...new Set(discardedFields)],
  };
}

export function serializePublicEventFilters(
  searchParams: URLSearchParams,
  filters: PublicEventFilterValues,
): URLSearchParams {
  const nextSearchParams = new URLSearchParams(searchParams);

  for (const filterName of SUPPORTED_URL_FILTERS) {
    nextSearchParams.delete(filterName);
  }

  if (filters.location) nextSearchParams.set("location", filters.location);
  if (filters.fromDate) nextSearchParams.set("from", filters.fromDate);
  if (filters.toDate) nextSearchParams.set("to", filters.toDate);

  return nextSearchParams;
}

function localDateBoundaryToUtc(dateValue: string, endOfDay: boolean): string {
  const [year, month, day] = dateValue.split("-").map(Number);
  const localDate = new Date(0);
  localDate.setFullYear(year, month - 1, day);
  localDate.setHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  return localDate.toISOString();
}

export function toPublicEventQuery(
  filters: PublicEventFilterValues,
): PublicEventQuery {
  const query: PublicEventQuery = {};

  if (filters.location) query.location = filters.location;
  if (filters.fromDate) {
    query.startsAtFrom = localDateBoundaryToUtc(filters.fromDate, false);
  }
  if (filters.toDate) {
    query.startsAtTo = localDateBoundaryToUtc(filters.toDate, true);
  }

  return query;
}
