import type { ApiResponse } from "../../types/api.types";
import type { Booking } from "../bookings/booking.types";
import type { OrganizerEvent } from "../events/event.types";

// The dashboard returns selected event fields, including the shared EventStatus.
export interface OrganizerDashboardEvent extends Pick<
  OrganizerEvent,
  | "id"
  | "title"
  | "description"
  | "location"
  | "capacity"
  | "startsAt"
  | "endsAt"
  | "timeZone"
  | "status"
> {
  confirmedBookingCount: number;
  remainingCapacity: number;
}

export interface OrganizerDashboardData {
  totalOwnedEvents: number;
  draftEventCount: number;
  publishedEventCount: number;
  cancelledEventCount: number;
  completedEventCount: number;
  totalConfirmedBookings: number;
  upcomingPublishedEvents: OrganizerDashboardEvent[];
  events: OrganizerDashboardEvent[];
}

export type OrganizerDashboardResponse = ApiResponse<OrganizerDashboardData>;

export type AttendeeDashboardEvent = Pick<
  OrganizerEvent,
  | "id"
  | "title"
  | "description"
  | "location"
  | "capacity"
  | "startsAt"
  | "endsAt"
  | "timeZone"
  | "status"
>;

export type AttendeeDashboardBooking = Omit<Booking, "attendeeId"> & {
  event: AttendeeDashboardEvent;
};

export interface AttendeeDashboardData {
  totalBookings: number;
  confirmedBookingCount: number;
  cancelledBookingCount: number;
  upcomingConfirmedBookings: AttendeeDashboardBooking[];
  pastConfirmedBookings: AttendeeDashboardBooking[];
  cancelledBookingHistory: AttendeeDashboardBooking[];
}

export type AttendeeDashboardResponse = ApiResponse<AttendeeDashboardData>;
