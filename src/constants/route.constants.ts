import { generatePath } from "react-router-dom";
import type { UserRole } from "../types/common.types";

export const ROUTE_PATHS = {
  PUBLIC: {
    HOME: "/",
    EVENTS: "/events",
    EVENT_DETAIL: "/events/:id",
  },
  AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
  },
  ORGANIZER: {
    DASHBOARD: "/organizer/dashboard",
    EVENTS: "/organizer/events",
    CREATE_EVENT: "/organizer/events/create",
    EDIT_EVENT: "/organizer/events/:id/edit",
  },
  ATTENDEE: {
    DASHBOARD: "/attendee/dashboard",
    BOOKINGS: "/attendee/bookings",
  },
  ERROR: {
    FORBIDDEN: "/403",
    NOT_FOUND: "*",
  },
} as const;

export function getEventDetailPath(eventId: string): string {
  return generatePath(ROUTE_PATHS.PUBLIC.EVENT_DETAIL, { id: eventId });
}

export function getOrganizerEventEditPath(eventId: string): string {
  return generatePath(ROUTE_PATHS.ORGANIZER.EDIT_EVENT, { id: eventId });
}

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "ORGANIZER":
      return ROUTE_PATHS.ORGANIZER.DASHBOARD;
    case "ATTENDEE":
      return ROUTE_PATHS.ATTENDEE.DASHBOARD;
    default: {
      const exhaustiveRole: never = role;
      return exhaustiveRole;
    }
  }
}
