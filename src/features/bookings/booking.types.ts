import type { ApiResponse } from "../../types/api.types";
import type { BookingStatus, EventStatus } from "../../types/common.types";
import type { PublicEvent } from "../events/event.types";

/** The booking record returned by the backend. */
export interface Booking {
  id: string;
  eventId: string;
  attendeeId: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

/** Event fields used by booking-oriented API representations when available. */
export type BookingEvent = Pick<
  PublicEvent,
  "id" | "title" | "capacity" | "startsAt" | "endsAt" | "timeZone" | "status"
> & {
  status: EventStatus;
};

/** Reserved for endpoints that return a booking with its related event. */
export type BookingWithEvent = Booking & { event: BookingEvent };

export interface CreateBookingRequest {
  eventId: string;
}

export interface BookingData {
  booking: Booking;
}

export interface BookingsData {
  bookings: Booking[];
}

export type CreateBookingResponse = ApiResponse<BookingData>;
export type CancelBookingResponse = ApiResponse<BookingData>;
export type MyBookingsResponse = ApiResponse<BookingsData>;
