import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { isCancel } from "axios";
import type { RootState } from "../../app/store";
import { api } from "../../api/axios";
import { API_ENDPOINTS } from "../../constants/api.constants";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import type {
  PublicEvent,
  PublicEventQuery,
  PublicEventsResponse,
} from "./event.types";

export interface EventsState {
  publicEvents: PublicEvent[];
  publicEventsStatus: ApiStatus;
  publicEventsError: ApiError | null;
  publicEventsRequestId: string | null;
}

const initialState: EventsState = {
  publicEvents: [],
  publicEventsStatus: "idle",
  publicEventsError: null,
  publicEventsRequestId: null,
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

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

const eventsSlice = createSlice({
  name: "events",
  initialState,
  reducers: {
    clearPublicEventsError: (state) => {
      state.publicEventsError = null;
    },
    resetPublicEvents: () => initialState,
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
      });
  },
});

export const { clearPublicEventsError, resetPublicEvents } = eventsSlice.actions;

export const selectPublicEvents = (state: RootState): PublicEvent[] =>
  state.events.publicEvents;
export const selectPublicEventsStatus = (state: RootState): ApiStatus =>
  state.events.publicEventsStatus;
export const selectPublicEventsError = (state: RootState): ApiError | null =>
  state.events.publicEventsError;

export const eventsReducer = eventsSlice.reducer;
