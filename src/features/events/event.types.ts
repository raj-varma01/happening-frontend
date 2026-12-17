import type { ApiResponse } from "../../types/api.types";
import type { EventStatus } from "../../types/common.types";

export interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  capacity: number;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  status: EventStatus;
  organizerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicEventQuery {
  startsAtFrom?: string;
  startsAtTo?: string;
  search?: string;
  location?: string;
  limit?: number;
  offset?: number;
}

export interface PublicEventsData {
  events: PublicEvent[];
}

export type PublicEventsResponse = ApiResponse<PublicEventsData>;

export interface PublicEventDetailData {
  event: PublicEventDetail;
}

export type PublicEventDetail = PublicEvent & {
  confirmedBookingCount: number;
  remainingCapacity: number;
};

export type PublicEventDetailResponse = ApiResponse<PublicEventDetailData>;

/** The organizer event representation is identical to the public event record. */
export type OrganizerEvent = PublicEvent;

export interface OrganizerEventsData {
  events: OrganizerEvent[];
}

export type OrganizerEventsResponse = ApiResponse<OrganizerEventsData>;

export interface CreateEventRequest {
  title: string;
  description: string;
  location: string;
  capacity: number;
  startsAt: string;
  endsAt: string;
  timeZone: string;
}

export type CreateEventResponse = PublicEventDetailResponse;

export interface UpdateEventRequest {
  title?: string;
  description?: string;
  location?: string;
  capacity?: number;
  startsAt?: string;
  endsAt?: string;
  timeZone?: string;
}

export type UpdateEventResponse = PublicEventDetailResponse;

export type PublishEventResponse = PublicEventDetailResponse;

export type CancelEventResponse = PublicEventDetailResponse;

export interface EventAttendee {
  attendeeId: string;
  name: string;
  email: string;
  registeredAt: string;
}

export interface EventAttendeesResponse {
  data: { attendees: EventAttendee[] };
}

/** DELETE /events/:id returns 204 with no response body. */
export type DeleteEventResponse = void;
