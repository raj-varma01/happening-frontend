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
  location?: string;
  limit?: number;
  offset?: number;
}

export interface PublicEventsData {
  events: PublicEvent[];
}

export type PublicEventsResponse = ApiResponse<PublicEventsData>;

export interface PublicEventDetailData {
  event: PublicEvent;
}

export type PublicEventDetailResponse = ApiResponse<PublicEventDetailData>;
