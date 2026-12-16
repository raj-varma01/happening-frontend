import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { isCancel } from "axios";
import { z } from "zod";
import type { RootState } from "../../app/store";
import { api } from "../../api/axios";
import { API_ENDPOINTS } from "../../constants/api.constants";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import type {
  PublicEvent,
  PublicEventDetailResponse,
  PublicEventQuery,
  PublicEventsResponse,
} from "./event.types";

export interface EventsState {
  publicEvents: PublicEvent[];
  publicEventsStatus: ApiStatus;
  publicEventsError: ApiError | null;
  publicEventsRequestId: string | null;
  selectedEvent: PublicEvent | null;
  selectedEventStatus: ApiStatus;
  selectedEventError: ApiError | null;
  selectedEventRequestId: string | null;
  selectedEventId: string | null;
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
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

const eventIdSchema = z.string().uuid();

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
  PublicEvent,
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
      });
  },
});

export const {
  clearPublicEventsError,
  resetPublicEvents,
  clearSelectedEventError,
  resetSelectedEvent,
} = eventsSlice.actions;

export const selectPublicEvents = (state: RootState): PublicEvent[] =>
  state.events.publicEvents;
export const selectPublicEventsStatus = (state: RootState): ApiStatus =>
  state.events.publicEventsStatus;
export const selectPublicEventsError = (state: RootState): ApiError | null =>
  state.events.publicEventsError;
export const selectSelectedEvent = (state: RootState): PublicEvent | null =>
  state.events.selectedEvent;
export const selectSelectedEventStatus = (state: RootState): ApiStatus =>
  state.events.selectedEventStatus;
export const selectSelectedEventError = (state: RootState): ApiError | null =>
  state.events.selectedEventError;
export const selectSelectedEventId = (state: RootState): string | null =>
  state.events.selectedEventId;

export const eventsReducer = eventsSlice.reducer;
