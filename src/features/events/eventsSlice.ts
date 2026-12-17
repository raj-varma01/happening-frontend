import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { isCancel } from "axios";
import { z } from "zod";
import type { RootState } from "../../app/store";
import { api } from "../../api/axios";
import { API_ENDPOINTS } from "../../constants/api.constants";
import {
  selectAccessToken,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../auth/authSlice";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import { isTokenExpired } from "../../utils/token.utils";
import type {
  CreateEventRequest,
  CreateEventResponse,
  CancelEventResponse,
  DeleteEventResponse,
  OrganizerEvent,
  OrganizerEventsResponse,
  PublishEventResponse,
  PublicEvent,
  PublicEventDetail,
  PublicEventDetailResponse,
  PublicEventQuery,
  PublicEventsResponse,
  UpdateEventRequest,
  UpdateEventResponse,
  EventAttendee,
  EventAttendeesResponse,
} from "./event.types";

export interface EventsState {
  publicEvents: PublicEvent[];
  publicEventsStatus: ApiStatus;
  publicEventsError: ApiError | null;
  publicEventsRequestId: string | null;
  selectedEvent: PublicEventDetail | null;
  selectedEventStatus: ApiStatus;
  selectedEventError: ApiError | null;
  selectedEventRequestId: string | null;
  selectedEventId: string | null;
  organizerEvents: OrganizerEvent[];
  organizerEventsStatus: ApiStatus;
  organizerEventsError: ApiError | null;
  organizerEventsRequestId: string | null;
  organizerEventsAcceptedRequestId: string | null;
  organizerEventsHasLoaded: boolean;
  attendees: EventAttendee[];
  attendeesStatus: ApiStatus;
  attendeesError: ApiError | null;
  attendeesRequestId: string | null;
  attendeesEventId: string | null;
  createEventStatus: ApiStatus;
  createEventError: ApiError | null;
  createEventRequestId: string | null;
  createEventAcceptedRequestId: string | null;
  updateEventStatus: ApiStatus;
  updateEventError: ApiError | null;
  updateEventRequestId: string | null;
  updateEventId: string | null;
  updateEventAcceptedRequestId: string | null;
  publishEventStatus: ApiStatus;
  publishEventError: ApiError | null;
  publishEventRequestId: string | null;
  publishEventId: string | null;
  publishEventAcceptedRequestId: string | null;
  cancelEventStatus: ApiStatus;
  cancelEventError: ApiError | null;
  cancelEventRequestId: string | null;
  cancelEventId: string | null;
  cancelEventAcceptedRequestId: string | null;
  deleteEventStatus: ApiStatus;
  deleteEventError: ApiError | null;
  deleteEventRequestId: string | null;
  deleteEventId: string | null;
  deleteEventAcceptedRequestId: string | null;
}

const initialState: EventsState = {
  publicEvents: [],
  publicEventsStatus: "idle",
  publicEventsError: null,
  publicEventsRequestId: null,
  selectedEvent: null,
  selectedEventStatus: "idle",
  selectedEventError: null,
  selectedEventRequestId: null,
  selectedEventId: null,
  organizerEvents: [],
  organizerEventsStatus: "idle",
  organizerEventsError: null,
  organizerEventsRequestId: null,
  organizerEventsAcceptedRequestId: null,
  organizerEventsHasLoaded: false,
  attendees: [],
  attendeesStatus: "idle",
  attendeesError: null,
  attendeesRequestId: null,
  attendeesEventId: null,
  createEventStatus: "idle",
  createEventError: null,
  createEventRequestId: null,
  createEventAcceptedRequestId: null,
  updateEventStatus: "idle",
  updateEventError: null,
  updateEventRequestId: null,
  updateEventId: null,
  updateEventAcceptedRequestId: null,
  publishEventStatus: "idle",
  publishEventError: null,
  publishEventRequestId: null,
  publishEventId: null,
  publishEventAcceptedRequestId: null,
  cancelEventStatus: "idle",
  cancelEventError: null,
  cancelEventRequestId: null,
  cancelEventId: null,
  cancelEventAcceptedRequestId: null,
  deleteEventStatus: "idle",
  deleteEventError: null,
  deleteEventRequestId: null,
  deleteEventId: null,
  deleteEventAcceptedRequestId: null,
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

const eventIdSchema = z.string().uuid();

const clearOrganizerStateFields = (state: EventsState): void => {
  state.organizerEvents = [];
  state.organizerEventsStatus = "idle";
  state.organizerEventsError = null;
  state.organizerEventsRequestId = null;
  state.organizerEventsAcceptedRequestId = null;
  state.organizerEventsHasLoaded = false;
  state.attendees = [];
  state.attendeesStatus = "idle";
  state.attendeesError = null;
  state.attendeesRequestId = null;
  state.attendeesEventId = null;
  state.createEventStatus = "idle";
  state.createEventError = null;
  state.createEventRequestId = null;
  state.createEventAcceptedRequestId = null;
  state.updateEventStatus = "idle";
  state.updateEventError = null;
  state.updateEventRequestId = null;
  state.updateEventId = null;
  state.updateEventAcceptedRequestId = null;
  state.publishEventStatus = "idle";
  state.publishEventError = null;
  state.publishEventRequestId = null;
  state.publishEventId = null;
  state.publishEventAcceptedRequestId = null;
  state.cancelEventStatus = "idle";
  state.cancelEventError = null;
  state.cancelEventRequestId = null;
  state.cancelEventId = null;
  state.cancelEventAcceptedRequestId = null;
  state.deleteEventStatus = "idle";
  state.deleteEventError = null;
  state.deleteEventRequestId = null;
  state.deleteEventId = null;
  state.deleteEventAcceptedRequestId = null;
};

const isAuthenticationBoundaryAction = (action: { type: string }): boolean =>
  action.type === "auth/clearCredentials" ||
  action.type === "auth/setCredentials" ||
  action.type === "auth/setRestoringToken" ||
  action.type === "auth/loginUser/pending" ||
  action.type === "auth/registerUser/pending";

export const fetchPublicEvents = createAsyncThunk<
  PublicEvent[],
  PublicEventQuery | undefined,
  { rejectValue: ApiError }
>(
  "events/fetchPublicEvents",
  async (query = {}, { rejectWithValue, signal }) => {
    const params: PublicEventQuery = {};

    if (query.startsAtFrom !== undefined) params.startsAtFrom = query.startsAtFrom;
    if (query.startsAtTo !== undefined) params.startsAtTo = query.startsAtTo;
    if (query.search !== undefined) params.search = query.search;
    if (query.location !== undefined) params.location = query.location;
    if (query.limit !== undefined) params.limit = query.limit;
    if (query.offset !== undefined) params.offset = query.offset;

    try {
      const response = await api.get<PublicEventsResponse>(
        API_ENDPOINTS.EVENTS.LIST,
        { params, signal },
      );

      return response.data.data.events;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
);

export const fetchPublicEventDetail = createAsyncThunk<
  PublicEventDetail,
  string,
  { rejectValue: ApiError }
>(
  "events/fetchPublicEventDetail",
  async (eventId, { rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "Invalid event ID.",
      });
    }

    try {
      const response = await api.get<PublicEventDetailResponse>(
        API_ENDPOINTS.EVENTS.DETAIL(eventId),
        { signal },
      );

      return response.data.data.event;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
);

export const fetchOrganizerEvents = createAsyncThunk<
  OrganizerEvent[],
  void,
  { state: RootState; rejectValue: ApiError }
>(
  "events/fetchOrganizerEvents",
  async (_, { getState, rejectWithValue, signal }) => {
    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.get<OrganizerEventsResponse>(
        API_ENDPOINTS.EVENTS.MINE,
        { signal },
      );

      return response.data.data.events;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
);

export const fetchEventAttendees = createAsyncThunk<
  EventAttendee[],
  string,
  { state: RootState; rejectValue: ApiError }
>(
  "events/fetchEventAttendees",
  async (eventId, { getState, rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({ code: "VALIDATION_ERROR", message: "Invalid event ID." });
    }
    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);
    if (!selectIsInitialized(state) || !selectIsAuthenticated(state) || accessToken === null || isTokenExpired(accessToken)) {
      return rejectWithValue({ code: "UNAUTHORIZED", message: "Authentication required" });
    }
    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({ code: "FORBIDDEN", message: "You are not authorized to perform this action" });
    }
    try {
      const response = await api.get<EventAttendeesResponse>(API_ENDPOINTS.EVENTS.ATTENDEES(eventId), { signal });
      return response.data.data.attendees;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) throw error;
      return rejectWithValue(normalizeApiError(error));
    }
  },
  { condition: (eventId, { getState }) => getState().events.attendeesStatus !== "pending" || getState().events.attendeesEventId !== eventId },
);

export const createEvent = createAsyncThunk<
  OrganizerEvent,
  CreateEventRequest,
  { state: RootState; rejectValue: ApiError }
>(
  "events/createEvent",
  async (request, { getState, rejectWithValue, signal }) => {
    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.post<CreateEventResponse>(
        API_ENDPOINTS.EVENTS.CREATE,
        request,
        { signal },
      );

      return response.data.data.event;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
  {
    condition: (_, { getState }) => getState().events.createEventStatus !== "pending",
  },
);

export const updateEvent = createAsyncThunk<
  OrganizerEvent,
  { eventId: string; updates: UpdateEventRequest },
  { state: RootState; rejectValue: ApiError }
>(
  "events/updateEvent",
  async ({ eventId, updates }, { getState, rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "Invalid event ID.",
      });
    }

    if (Object.keys(updates).length === 0) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "At least one event field must be updated.",
      });
    }

    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.patch<UpdateEventResponse>(
        API_ENDPOINTS.EVENTS.UPDATE(eventId),
        updates,
        { signal },
      );

      return response.data.data.event;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
  {
    condition: ({ eventId }, { getState }) => {
      const state = getState().events;
      return (
        state.updateEventStatus !== "pending" &&
        !(state.publishEventStatus === "pending" && state.publishEventId === eventId) &&
        !(state.cancelEventStatus === "pending" && state.cancelEventId === eventId) &&
        !(state.deleteEventStatus === "pending" && state.deleteEventId === eventId)
      );
    },
  },
);

export const publishEvent = createAsyncThunk<
  OrganizerEvent,
  string,
  { state: RootState; rejectValue: ApiError }
>(
  "events/publishEvent",
  async (eventId, { getState, rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "Invalid event ID.",
      });
    }

    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.post<PublishEventResponse>(
        API_ENDPOINTS.EVENTS.PUBLISH(eventId),
        undefined,
        { signal },
      );

      return response.data.data.event;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
  {
    condition: (eventId, { getState }) => {
      const state = getState().events;
      return (
        state.publishEventStatus !== "pending" &&
        !(state.updateEventStatus === "pending" && state.updateEventId === eventId) &&
        !(state.cancelEventStatus === "pending" && state.cancelEventId === eventId) &&
        !(state.deleteEventStatus === "pending" && state.deleteEventId === eventId)
      );
    },
  },
);

export const cancelEvent = createAsyncThunk<
  OrganizerEvent,
  string,
  { state: RootState; rejectValue: ApiError }
>(
  "events/cancelEvent",
  async (eventId, { getState, rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "Invalid event ID.",
      });
    }

    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.post<CancelEventResponse>(
        API_ENDPOINTS.EVENTS.CANCEL(eventId),
        undefined,
        { signal },
      );

      return response.data.data.event;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
  {
    condition: (eventId, { getState }) => {
      const state = getState().events;
      return (
        state.cancelEventStatus !== "pending" &&
        !(state.publishEventStatus === "pending" && state.publishEventId === eventId) &&
        !(state.updateEventStatus === "pending" && state.updateEventId === eventId) &&
        !(state.deleteEventStatus === "pending" && state.deleteEventId === eventId)
      );
    },
  },
);

export const deleteEvent = createAsyncThunk<
  string,
  string,
  { state: RootState; rejectValue: ApiError }
>(
  "events/deleteEvent",
  async (eventId, { getState, rejectWithValue, signal }) => {
    if (!eventIdSchema.safeParse(eventId).success) {
      return rejectWithValue({
        code: "VALIDATION_ERROR",
        message: "Invalid event ID.",
      });
    }

    const state = getState();
    const accessToken = selectAccessToken(state);
    const currentUser = selectCurrentUser(state);

    if (
      !selectIsInitialized(state) ||
      !selectIsAuthenticated(state) ||
      accessToken === null ||
      isTokenExpired(accessToken)
    ) {
      return rejectWithValue({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    if (currentUser?.role !== "ORGANIZER") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      await api.delete<DeleteEventResponse>(API_ENDPOINTS.EVENTS.DELETE(eventId), { signal });
      return eventId;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
  {
    condition: (eventId, { getState }) => {
      const state = getState().events;
      return (
        state.deleteEventStatus !== "pending" &&
        !(state.updateEventStatus === "pending" && state.updateEventId === eventId) &&
        !(state.publishEventStatus === "pending" && state.publishEventId === eventId) &&
        !(state.cancelEventStatus === "pending" && state.cancelEventId === eventId)
      );
    },
  },
);

const compareOrganizerEvents = (first: OrganizerEvent, second: OrganizerEvent): number => {
  const firstStart = Date.parse(first.startsAt);
  const secondStart = Date.parse(second.startsAt);

  if (firstStart !== secondStart) {
    return firstStart - secondStart;
  }

  return first.id.localeCompare(second.id);
};

const insertOrganizerEvent = (
  events: OrganizerEvent[],
  event: OrganizerEvent,
): OrganizerEvent[] => {
  const withoutExistingEvent = events.filter((existingEvent) => existingEvent.id !== event.id);
  return [...withoutExistingEvent, event].sort(compareOrganizerEvents);
};

const eventsSlice = createSlice({
  name: "events",
  initialState,
  reducers: {
    clearPublicEventsError: (state) => {
      state.publicEventsError = null;
    },
    resetPublicEvents: (state) => {
      state.publicEvents = [];
      state.publicEventsStatus = "idle";
      state.publicEventsError = null;
      state.publicEventsRequestId = null;
    },
    clearSelectedEventError: (state) => {
      state.selectedEventError = null;
    },
    resetSelectedEvent: (state) => {
      state.selectedEvent = null;
      state.selectedEventStatus = "idle";
      state.selectedEventError = null;
      state.selectedEventRequestId = null;
      state.selectedEventId = null;
    },
    clearOrganizerEventsError: (state) => {
      state.organizerEventsError = null;
    },
    clearCreateEventError: (state) => {
      state.createEventError = null;
    },
    resetOrganizerEvents: (state) => {
      state.organizerEvents = [];
      state.organizerEventsStatus = "idle";
      state.organizerEventsError = null;
      state.organizerEventsRequestId = null;
      state.organizerEventsAcceptedRequestId = null;
      state.organizerEventsHasLoaded = false;
    },
    resetEventAttendees: (state) => {
      state.attendees = [];
      state.attendeesStatus = "idle";
      state.attendeesError = null;
      state.attendeesRequestId = null;
      state.attendeesEventId = null;
    },
    resetCreateEventState: (state) => {
      state.createEventStatus = "idle";
      state.createEventError = null;
      state.createEventRequestId = null;
      state.createEventAcceptedRequestId = null;
    },
    clearUpdateEventError: (state) => {
      state.updateEventError = null;
    },
    resetUpdateEventState: (state) => {
      state.updateEventStatus = "idle";
      state.updateEventError = null;
      state.updateEventRequestId = null;
      state.updateEventId = null;
      state.updateEventAcceptedRequestId = null;
    },
    resetPublishEventState: (state) => {
      state.publishEventStatus = "idle";
      state.publishEventError = null;
      state.publishEventRequestId = null;
      state.publishEventId = null;
      state.publishEventAcceptedRequestId = null;
    },
    clearPublishEventError: (state) => {
      state.publishEventError = null;
    },
    resetCancelEventState: (state) => {
      state.cancelEventStatus = "idle";
      state.cancelEventError = null;
      state.cancelEventRequestId = null;
      state.cancelEventId = null;
      state.cancelEventAcceptedRequestId = null;
    },
    clearCancelEventError: (state) => {
      state.cancelEventError = null;
    },
    resetDeleteEventState: (state) => {
      state.deleteEventStatus = "idle";
      state.deleteEventError = null;
      state.deleteEventRequestId = null;
      state.deleteEventId = null;
      state.deleteEventAcceptedRequestId = null;
    },
    clearDeleteEventError: (state) => {
      state.deleteEventError = null;
    },
    resetOrganizerState: clearOrganizerStateFields,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicEvents.pending, (state, action) => {
        state.publicEventsStatus = "pending";
        state.publicEventsError = null;
        state.publicEventsRequestId = action.meta.requestId;
      })
      .addCase(fetchPublicEvents.fulfilled, (state, action) => {
        if (state.publicEventsRequestId !== action.meta.requestId) {
          return;
        }

        state.publicEvents = action.payload;
        state.publicEventsStatus = "success";
        state.publicEventsError = null;
        state.publicEventsRequestId = null;
      })
      .addCase(fetchPublicEvents.rejected, (state, action) => {
        if (state.publicEventsRequestId !== action.meta.requestId) {
          return;
        }

        state.publicEventsRequestId = null;

        if (action.meta.aborted) {
          state.publicEventsStatus = "idle";
          state.publicEventsError = null;
          return;
        }

        state.publicEventsStatus = "failed";
        state.publicEventsError = action.payload ?? fallbackApiError;
      })
      .addCase(fetchPublicEventDetail.pending, (state, action) => {
        state.selectedEventStatus = "pending";
        state.selectedEventError = null;
        state.selectedEvent = null;
        state.selectedEventId = action.meta.arg;
        state.selectedEventRequestId = action.meta.requestId;
      })
      .addCase(fetchPublicEventDetail.fulfilled, (state, action) => {
        if (
          state.selectedEventRequestId !== action.meta.requestId ||
          state.selectedEventId !== action.meta.arg
        ) {
          return;
        }

        state.selectedEvent = action.payload;
        state.selectedEventStatus = "success";
        state.selectedEventError = null;
        state.selectedEventRequestId = null;
      })
      .addCase(fetchPublicEventDetail.rejected, (state, action) => {
        if (
          state.selectedEventRequestId !== action.meta.requestId ||
          state.selectedEventId !== action.meta.arg
        ) {
          return;
        }

        state.selectedEventRequestId = null;
        state.selectedEvent = null;

        if (action.meta.aborted) {
          state.selectedEventStatus = "idle";
          state.selectedEventError = null;
          return;
        }

        state.selectedEventStatus = "failed";
        state.selectedEventError = action.payload ?? fallbackApiError;
      })
      .addCase(fetchOrganizerEvents.pending, (state, action) => {
        state.organizerEventsStatus = "pending";
        state.organizerEventsError = null;
        state.organizerEventsRequestId = action.meta.requestId;
        state.organizerEventsAcceptedRequestId = null;
      })
      .addCase(fetchOrganizerEvents.fulfilled, (state, action) => {
        if (state.organizerEventsRequestId !== action.meta.requestId) {
          return;
        }

        state.organizerEvents = action.payload;
        state.organizerEventsStatus = "success";
        state.organizerEventsError = null;
        state.organizerEventsRequestId = null;
        state.organizerEventsAcceptedRequestId = action.meta.requestId;
        state.organizerEventsHasLoaded = true;
      })
      .addCase(fetchOrganizerEvents.rejected, (state, action) => {
        if (state.organizerEventsRequestId !== action.meta.requestId) {
          return;
        }

        state.organizerEventsRequestId = null;
        state.organizerEventsAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.organizerEventsStatus = "idle";
          state.organizerEventsError = null;
          return;
        }

        state.organizerEventsStatus = "failed";
        state.organizerEventsError = action.payload ?? fallbackApiError;
      })
      .addCase(fetchEventAttendees.pending, (state, action) => {
        state.attendees = [];
        state.attendeesStatus = "pending";
        state.attendeesError = null;
        state.attendeesRequestId = action.meta.requestId;
        state.attendeesEventId = action.meta.arg;
      })
      .addCase(fetchEventAttendees.fulfilled, (state, action) => {
        if (state.attendeesRequestId !== action.meta.requestId || state.attendeesEventId !== action.meta.arg) return;
        state.attendees = action.payload;
        state.attendeesStatus = "success";
        state.attendeesRequestId = null;
      })
      .addCase(fetchEventAttendees.rejected, (state, action) => {
        if (state.attendeesRequestId !== action.meta.requestId || state.attendeesEventId !== action.meta.arg) return;
        state.attendeesRequestId = null;
        if (action.meta.aborted) {
          state.attendeesStatus = "idle";
          state.attendeesError = null;
          return;
        }
        state.attendeesStatus = "failed";
        state.attendeesError = action.payload ?? fallbackApiError;
      })
      .addCase(createEvent.pending, (state, action) => {
        state.createEventStatus = "pending";
        state.createEventError = null;
        state.createEventRequestId = action.meta.requestId;
        state.createEventAcceptedRequestId = null;
      })
      .addCase(createEvent.fulfilled, (state, action) => {
        if (state.createEventRequestId !== action.meta.requestId) {
          return;
        }

        state.createEventStatus = "success";
        state.createEventError = null;
        state.createEventRequestId = null;
        state.createEventAcceptedRequestId = action.meta.requestId;
        state.organizerEvents = insertOrganizerEvent(state.organizerEvents, action.payload);
        state.organizerEventsAcceptedRequestId = null;

        if (state.organizerEventsRequestId !== null) {
          state.organizerEventsRequestId = null;
          state.organizerEventsAcceptedRequestId = null;
          if (state.organizerEventsStatus === "pending") {
            state.organizerEventsStatus = "idle";
          }
        }
      })
      .addCase(createEvent.rejected, (state, action) => {
        if (state.createEventRequestId !== action.meta.requestId) {
          return;
        }

        state.createEventRequestId = null;
        state.createEventAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.createEventStatus = "idle";
          state.createEventError = null;
          return;
        }

        state.createEventStatus = "failed";
        state.createEventError = action.payload ?? fallbackApiError;
      })
      .addCase(updateEvent.pending, (state, action) => {
        state.updateEventStatus = "pending";
        state.updateEventError = null;
        state.updateEventRequestId = action.meta.requestId;
        state.updateEventId = action.meta.arg.eventId;
        state.updateEventAcceptedRequestId = null;
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        if (
          state.updateEventRequestId !== action.meta.requestId ||
          state.updateEventId !== action.meta.arg.eventId
        ) {
          return;
        }

        state.updateEventStatus = "success";
        state.updateEventError = null;
        state.updateEventRequestId = null;
        state.updateEventAcceptedRequestId = action.meta.requestId;
        state.organizerEvents = insertOrganizerEvent(state.organizerEvents, action.payload);
        state.organizerEventsAcceptedRequestId = null;

        if (state.organizerEventsRequestId !== null) {
          state.organizerEventsRequestId = null;
          state.organizerEventsAcceptedRequestId = null;
          if (state.organizerEventsStatus === "pending") {
            state.organizerEventsStatus = "idle";
          }
        }
      })
      .addCase(updateEvent.rejected, (state, action) => {
        if (
          state.updateEventRequestId !== action.meta.requestId ||
          state.updateEventId !== action.meta.arg.eventId
        ) {
          return;
        }

        state.updateEventRequestId = null;
        state.updateEventAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.updateEventStatus = "idle";
          state.updateEventError = null;
          state.updateEventId = null;
          return;
        }

        state.updateEventStatus = "failed";
        state.updateEventError = action.payload ?? fallbackApiError;
      })
      .addCase(publishEvent.pending, (state, action) => {
        state.publishEventStatus = "pending";
        state.publishEventError = null;
        state.publishEventRequestId = action.meta.requestId;
        state.publishEventId = action.meta.arg;
        state.publishEventAcceptedRequestId = null;
      })
      .addCase(publishEvent.fulfilled, (state, action) => {
        if (
          state.publishEventRequestId !== action.meta.requestId ||
          state.publishEventId !== action.meta.arg
        ) {
          return;
        }

        state.publishEventStatus = "success";
        state.publishEventError = null;
        state.publishEventRequestId = null;
        state.publishEventAcceptedRequestId = action.meta.requestId;
        state.organizerEvents = insertOrganizerEvent(state.organizerEvents, action.payload);
        state.organizerEventsAcceptedRequestId = null;

        if (state.organizerEventsRequestId !== null) {
          state.organizerEventsRequestId = null;
          state.organizerEventsAcceptedRequestId = null;
          if (state.organizerEventsStatus === "pending") {
            state.organizerEventsStatus = "idle";
          }
        }
      })
      .addCase(publishEvent.rejected, (state, action) => {
        if (
          state.publishEventRequestId !== action.meta.requestId ||
          state.publishEventId !== action.meta.arg
        ) {
          return;
        }

        state.publishEventRequestId = null;
        state.publishEventAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.publishEventStatus = "idle";
          state.publishEventError = null;
          state.publishEventId = null;
          return;
        }

        state.publishEventStatus = "failed";
        state.publishEventError = action.payload ?? fallbackApiError;
      })
      .addCase(cancelEvent.pending, (state, action) => {
        state.cancelEventStatus = "pending";
        state.cancelEventError = null;
        state.cancelEventRequestId = action.meta.requestId;
        state.cancelEventId = action.meta.arg;
        state.cancelEventAcceptedRequestId = null;
      })
      .addCase(cancelEvent.fulfilled, (state, action) => {
        if (
          state.cancelEventRequestId !== action.meta.requestId ||
          state.cancelEventId !== action.meta.arg
        ) {
          return;
        }

        state.cancelEventStatus = "success";
        state.cancelEventError = null;
        state.cancelEventRequestId = null;
        state.cancelEventAcceptedRequestId = action.meta.requestId;
        state.organizerEvents = insertOrganizerEvent(state.organizerEvents, action.payload);
        state.organizerEventsAcceptedRequestId = null;

        if (state.organizerEventsRequestId !== null) {
          state.organizerEventsRequestId = null;
          state.organizerEventsAcceptedRequestId = null;
          if (state.organizerEventsStatus === "pending") {
            state.organizerEventsStatus = "idle";
          }
        }
      })
      .addCase(cancelEvent.rejected, (state, action) => {
        if (
          state.cancelEventRequestId !== action.meta.requestId ||
          state.cancelEventId !== action.meta.arg
        ) {
          return;
        }

        state.cancelEventRequestId = null;
        state.cancelEventAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.cancelEventStatus = "idle";
          state.cancelEventError = null;
          state.cancelEventId = null;
          return;
        }

        state.cancelEventStatus = "failed";
        state.cancelEventError = action.payload ?? fallbackApiError;
      })
      .addCase(deleteEvent.pending, (state, action) => {
        state.deleteEventStatus = "pending";
        state.deleteEventError = null;
        state.deleteEventRequestId = action.meta.requestId;
        state.deleteEventId = action.meta.arg;
        state.deleteEventAcceptedRequestId = null;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        if (
          state.deleteEventRequestId !== action.meta.requestId ||
          state.deleteEventId !== action.meta.arg
        ) {
          return;
        }

        state.deleteEventStatus = "success";
        state.deleteEventError = null;
        state.deleteEventRequestId = null;
        state.deleteEventAcceptedRequestId = action.meta.requestId;
        state.organizerEvents = state.organizerEvents.filter(
          (event) => event.id !== action.payload,
        );
        state.organizerEventsAcceptedRequestId = null;

        if (state.organizerEventsRequestId !== null) {
          state.organizerEventsRequestId = null;
          state.organizerEventsAcceptedRequestId = null;
          if (state.organizerEventsStatus === "pending") {
            state.organizerEventsStatus = "idle";
          }
        }
      })
      .addCase(deleteEvent.rejected, (state, action) => {
        if (
          state.deleteEventRequestId !== action.meta.requestId ||
          state.deleteEventId !== action.meta.arg
        ) {
          return;
        }

        state.deleteEventRequestId = null;
        state.deleteEventAcceptedRequestId = null;

        if (action.meta.aborted) {
          state.deleteEventStatus = "idle";
          state.deleteEventError = null;
          state.deleteEventId = null;
          return;
        }

        state.deleteEventStatus = "failed";
        state.deleteEventError = action.payload ?? fallbackApiError;
      })
      .addMatcher(isAuthenticationBoundaryAction, (state) => {
        clearOrganizerStateFields(state);
      });
  },
});

export const {
  clearPublicEventsError,
  resetPublicEvents,
  clearSelectedEventError,
  resetSelectedEvent,
  clearOrganizerEventsError,
  clearUpdateEventError,
  clearCreateEventError,
  resetOrganizerEvents,
  resetEventAttendees,
  resetCreateEventState,
  resetUpdateEventState,
  resetPublishEventState,
  clearPublishEventError,
  clearCancelEventError,
  resetCancelEventState,
  resetDeleteEventState,
  clearDeleteEventError,
  resetOrganizerState,
} = eventsSlice.actions;

export const selectPublicEvents = (state: RootState): PublicEvent[] =>
  state.events.publicEvents;
export const selectPublicEventsStatus = (state: RootState): ApiStatus =>
  state.events.publicEventsStatus;
export const selectPublicEventsError = (state: RootState): ApiError | null =>
  state.events.publicEventsError;
export const selectSelectedEvent = (state: RootState): PublicEventDetail | null =>
  state.events.selectedEvent;
export const selectSelectedEventStatus = (state: RootState): ApiStatus =>
  state.events.selectedEventStatus;
export const selectSelectedEventError = (state: RootState): ApiError | null =>
  state.events.selectedEventError;
export const selectSelectedEventId = (state: RootState): string | null =>
  state.events.selectedEventId;
export const selectOrganizerEvents = (state: RootState): OrganizerEvent[] =>
  state.events.organizerEvents;
export const selectOrganizerEventsStatus = (state: RootState): ApiStatus =>
  state.events.organizerEventsStatus;
export const selectOrganizerEventsError = (state: RootState): ApiError | null =>
  state.events.organizerEventsError;
export const selectOrganizerEventsAcceptedRequestId = (state: RootState): string | null =>
  state.events.organizerEventsAcceptedRequestId;
export const selectOrganizerEventsHasLoaded = (state: RootState): boolean =>
  state.events.organizerEventsHasLoaded;
export const selectEventAttendees = (state: RootState): EventAttendee[] => state.events.attendees;
export const selectEventAttendeesStatus = (state: RootState): ApiStatus => state.events.attendeesStatus;
export const selectEventAttendeesError = (state: RootState): ApiError | null => state.events.attendeesError;
export const selectEventAttendeesEventId = (state: RootState): string | null => state.events.attendeesEventId;
export const selectCreateEventStatus = (state: RootState): ApiStatus =>
  state.events.createEventStatus;
export const selectCreateEventError = (state: RootState): ApiError | null =>
  state.events.createEventError;
export const selectUpdateEventStatus = (state: RootState): ApiStatus =>
  state.events.updateEventStatus;
export const selectUpdateEventError = (state: RootState): ApiError | null =>
  state.events.updateEventError;
export const selectUpdateEventId = (state: RootState): string | null =>
  state.events.updateEventId;
export const selectPublishEventStatus = (state: RootState): ApiStatus =>
  state.events.publishEventStatus;
export const selectPublishEventError = (state: RootState): ApiError | null =>
  state.events.publishEventError;
export const selectPublishEventId = (state: RootState): string | null =>
  state.events.publishEventId;
export const selectCancelEventStatus = (state: RootState): ApiStatus =>
  state.events.cancelEventStatus;
export const selectCancelEventError = (state: RootState): ApiError | null =>
  state.events.cancelEventError;
export const selectCancelEventId = (state: RootState): string | null =>
  state.events.cancelEventId;
export const selectDeleteEventStatus = (state: RootState): ApiStatus =>
  state.events.deleteEventStatus;
export const selectDeleteEventError = (state: RootState): ApiError | null =>
  state.events.deleteEventError;
export const selectDeleteEventId = (state: RootState): string | null =>
  state.events.deleteEventId;

export const eventsReducer = eventsSlice.reducer;
