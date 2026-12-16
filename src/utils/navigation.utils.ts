import { matchPath } from "react-router-dom";
import { z } from "zod";
import { getDashboardPath, ROUTE_PATHS } from "../constants/route.constants";
import type { UserRole } from "../types/common.types";

interface AttemptedDestination {
  pathname: string;
  search: string;
  hash: string;
}

export interface PostAuthNavigationState {
  from: AttemptedDestination;
}

const hasValidPercentEncoding = (value: string): boolean =>
  !/%(?![0-9a-fA-F]{2})/.test(value);

const hasControlCharacter = (value: string): boolean =>
  [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });

const isSafePathname = (pathname: unknown): pathname is string => {
  if (
    typeof pathname !== "string" ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("\\") ||
    pathname.includes("?") ||
    pathname.includes("#") ||
    hasControlCharacter(pathname) ||
    !hasValidPercentEncoding(pathname) ||
    /%(?:2f|2F|5c|5C|2e|2E)/.test(pathname)
  ) {
    return false;
  }

  return !pathname.split("/").some((segment) => segment === "." || segment === "..");
};

const isSafeSearch = (search: unknown): search is string =>
  typeof search === "string" &&
  (search === "" || search.startsWith("?")) &&
  !search.includes("\\") &&
  !search.includes("#") &&
  !hasControlCharacter(search) &&
  hasValidPercentEncoding(search);

const isSafeHash = (hash: unknown): hash is string =>
  typeof hash === "string" &&
  (hash === "" || hash.startsWith("#")) &&
  !hash.includes("\\") &&
  !hasControlCharacter(hash) &&
  hasValidPercentEncoding(hash);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const getAttemptedDestination = (value: unknown): unknown => {
  if (isRecord(value) && "from" in value) {
    return value.from;
  }

  return value;
};

const parseAttemptedDestination = (value: unknown): AttemptedDestination | null => {
  const candidate = getAttemptedDestination(value);
  if (!isRecord(candidate)) {
    return null;
  }

  const { pathname, search, hash } = candidate;
  if (!isSafePathname(pathname) || !isSafeSearch(search) || !isSafeHash(hash)) {
    return null;
  }

  return { pathname, search, hash };
};

const isExactRoute = (pathname: string, path: string): boolean =>
  matchPath({ path, end: true, caseSensitive: true }, pathname) !== null;

const eventIdSchema = z.string().uuid();

const isValidPublicEventDetailPath = (pathname: string): boolean => {
  const match = matchPath(
    { path: ROUTE_PATHS.PUBLIC.EVENT_DETAIL, end: true, caseSensitive: true },
    pathname,
  );
  const eventId = match?.params.id;

  return eventId !== undefined && eventIdSchema.safeParse(eventId).success;
};

const isValidOrganizerEditPath = (pathname: string): boolean => {
  const match = matchPath(
    { path: ROUTE_PATHS.ORGANIZER.EDIT_EVENT, end: true, caseSensitive: true },
    pathname,
  );
  const eventId = match?.params.id;

  return eventId !== undefined && eventId.length > 0 && !eventId.includes("\\");
};

const isAllowedDestination = (pathname: string, role?: UserRole): boolean => {
  const organizerAllowed =
    isExactRoute(pathname, ROUTE_PATHS.ORGANIZER.DASHBOARD) ||
    isExactRoute(pathname, ROUTE_PATHS.ORGANIZER.EVENTS) ||
    isExactRoute(pathname, ROUTE_PATHS.ORGANIZER.CREATE_EVENT) ||
    isValidOrganizerEditPath(pathname);
  const attendeeAllowed =
    isExactRoute(pathname, ROUTE_PATHS.ATTENDEE.DASHBOARD) ||
    isExactRoute(pathname, ROUTE_PATHS.ATTENDEE.BOOKINGS) ||
    isValidPublicEventDetailPath(pathname);

  return role === "ORGANIZER"
    ? organizerAllowed
    : role === "ATTENDEE"
      ? attendeeAllowed
      : organizerAllowed || attendeeAllowed;
};

export function getPostAuthNavigationState(
  navigationState: unknown,
): PostAuthNavigationState | undefined {
  const destination = parseAttemptedDestination(navigationState);
  if (destination === null || !isAllowedDestination(destination.pathname)) {
    return undefined;
  }

  return { from: destination };
}

export function getPostAuthRedirect(
  role: UserRole,
  navigationState: unknown,
): string {
  const destination = parseAttemptedDestination(navigationState);
  if (destination === null || !isAllowedDestination(destination.pathname, role)) {
    return getDashboardPath(role);
  }

  return `${destination.pathname}${destination.search}${destination.hash}`;
}
