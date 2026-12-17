import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { isCancel } from "axios";
import type { RootState } from "../../app/store";
import { api } from "../../api/axios";
import { API_ENDPOINTS } from "../../constants/api.constants";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import { isTokenExpired } from "../../utils/token.utils";
import {
  selectAccessToken,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../auth/authSlice";
import type {
  Booking,
  CancelBookingResponse,
  CreateBookingResponse,
  MyBookingsResponse,
} from "./booking.types";

export interface BookingsState {
  bookings: Booking[];
  listingStatus: ApiStatus;
  listingError: ApiError | null;
  listingRequestId: string | null;
  listingAcceptedRequestId: string | null;
  createStatus: ApiStatus;
  createError: ApiError | null;
  createRequestId: string | null;
  createEventId: string | null;
  createAcceptedRequestId: string | null;
  cancelStatus: ApiStatus;
  cancelError: ApiError | null;
  cancelRequestId: string | null;
  cancelBookingId: string | null;
  cancelAcceptedRequestId: string | null;
}

const initialState: BookingsState = {
  bookings: [],
  listingStatus: "idle",
  listingError: null,
  listingRequestId: null,
  listingAcceptedRequestId: null,
  createStatus: "idle",
  createError: null,
  createRequestId: null,
  createEventId: null,
  createAcceptedRequestId: null,
  cancelStatus: "idle",
  cancelError: null,
  cancelRequestId: null,
  cancelBookingId: null,
  cancelAcceptedRequestId: null,
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

const authError = (code: "UNAUTHORIZED" | "FORBIDDEN"): ApiError => ({
  code,
  message: code === "UNAUTHORIZED" ? "Authentication required" : "You are not authorized to perform this action",
});

const bookingAccessError = (state: RootState): ApiError | null => {
  const token = selectAccessToken(state);
  if (
    !selectIsInitialized(state) ||
    !selectIsAuthenticated(state) ||
    token === null ||
    isTokenExpired(token)
  ) {
    return authError("UNAUTHORIZED");
  }

  return selectCurrentUser(state)?.role === "ATTENDEE" ? null : authError("FORBIDDEN");
};

const isAuthenticationBoundaryAction = (action: { type: string }): boolean =>
  action.type === "auth/clearCredentials" ||
  action.type === "auth/setCredentials" ||
  action.type === "auth/setRestoringToken" ||
  action.type === "auth/loginUser/pending" ||
  action.type === "auth/registerUser/pending";

const resetBookingState = (state: BookingsState): void => {
  state.bookings = [];
  state.listingStatus = "idle";
  state.listingError = null;
  state.listingRequestId = null;
  state.listingAcceptedRequestId = null;
  state.createStatus = "idle";
  state.createError = null;
  state.createRequestId = null;
  state.createEventId = null;
  state.createAcceptedRequestId = null;
  state.cancelStatus = "idle";
  state.cancelError = null;
  state.cancelRequestId = null;
  state.cancelBookingId = null;
  state.cancelAcceptedRequestId = null;
};

export const fetchMyBookings = createAsyncThunk<
  Booking[],
  void,
  { state: RootState; rejectValue: ApiError }
>("bookings/fetchMyBookings", async (_, { getState, rejectWithValue, signal }) => {
  const state = getState();
  const accessError = bookingAccessError(state);
  if (accessError !== null) return rejectWithValue(accessError);

  try {
    const response = await api.get<MyBookingsResponse>(API_ENDPOINTS.BOOKINGS.MINE, { signal });
    return response.data.data.bookings;
  } catch (error: unknown) {
    if (signal.aborted || isCancel(error)) throw error;
    return rejectWithValue(normalizeApiError(error));
  }
}, {
  condition: (_, { getState }) => getState().bookings.listingStatus !== "pending",
});

export const createBooking = createAsyncThunk<
  Booking,
  string,
  { state: RootState; rejectValue: ApiError }
>("bookings/createBooking", async (eventId, { getState, rejectWithValue, signal }) => {
  const state = getState();
  const accessError = bookingAccessError(state);
  if (accessError !== null) return rejectWithValue(accessError);

  try {
    const response = await api.post<CreateBookingResponse>(
      API_ENDPOINTS.BOOKINGS.CREATE(eventId),
      undefined,
      { signal },
    );
    return response.data.data.booking;
  } catch (error: unknown) {
    if (signal.aborted || isCancel(error)) throw error;
    return rejectWithValue(normalizeApiError(error));
  }
}, {
  condition: (_, { getState }) => getState().bookings.createStatus !== "pending",
});

export const cancelBooking = createAsyncThunk<
  Booking,
  string,
  { state: RootState; rejectValue: ApiError }
>("bookings/cancelBooking", async (bookingId, { getState, rejectWithValue, signal }) => {
  const state = getState();
  const accessError = bookingAccessError(state);
  if (accessError !== null) return rejectWithValue(accessError);

  try {
    const response = await api.post<CancelBookingResponse>(
      API_ENDPOINTS.BOOKINGS.CANCEL(bookingId),
      undefined,
      { signal },
    );
    return response.data.data.booking;
  } catch (error: unknown) {
    if (signal.aborted || isCancel(error)) throw error;
    return rejectWithValue(normalizeApiError(error));
  }
}, {
  condition: (bookingId, { getState }) => {
    const state = getState().bookings;
    return state.cancelStatus !== "pending" && state.cancelBookingId !== bookingId;
  },
});

const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    clearListingError: (state) => { state.listingError = null; },
    clearCreateError: (state) => { state.createError = null; },
    clearCancelError: (state) => { state.cancelError = null; },
    resetBookings: resetBookingState,
    resetCreateBookingState: (state) => {
      state.createStatus = "idle";
      state.createError = null;
      state.createRequestId = null;
      state.createEventId = null;
      state.createAcceptedRequestId = null;
    },
    resetCancelBookingState: (state) => {
      state.cancelStatus = "idle";
      state.cancelError = null;
      state.cancelRequestId = null;
      state.cancelBookingId = null;
      state.cancelAcceptedRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyBookings.pending, (state, action) => {
        state.listingStatus = "pending";
        state.listingError = null;
        state.listingRequestId = action.meta.requestId;
        state.listingAcceptedRequestId = null;
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        if (state.listingRequestId !== action.meta.requestId) return;
        state.bookings = action.payload;
        state.listingStatus = "success";
        state.listingRequestId = null;
        state.listingAcceptedRequestId = action.meta.requestId;
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        if (state.listingRequestId !== action.meta.requestId) return;
        state.listingRequestId = null;
        state.listingAcceptedRequestId = null;
        if (action.meta.aborted) {
          state.listingStatus = "idle";
          state.listingError = null;
          return;
        }
        state.listingStatus = "failed";
        state.listingError = action.payload ?? fallbackApiError;
      })
      .addCase(createBooking.pending, (state, action) => {
        state.createStatus = "pending";
        state.createError = null;
        state.createRequestId = action.meta.requestId;
        state.createEventId = action.meta.arg;
        state.createAcceptedRequestId = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        if (state.createRequestId !== action.meta.requestId || state.createEventId !== action.meta.arg) return;
        state.createStatus = "success";
        state.createError = null;
        state.createRequestId = null;
        state.createAcceptedRequestId = action.meta.requestId;
        state.bookings = [action.payload, ...state.bookings.filter((booking) => booking.id !== action.payload.id)];
        if (state.listingRequestId !== null) {
          state.listingRequestId = null;
          state.listingAcceptedRequestId = null;
          if (state.listingStatus === "pending") state.listingStatus = "idle";
        }
      })
      .addCase(createBooking.rejected, (state, action) => {
        if (state.createRequestId !== action.meta.requestId || state.createEventId !== action.meta.arg) return;
        state.createRequestId = null;
        state.createAcceptedRequestId = null;
        if (action.meta.aborted) {
          state.createStatus = "idle";
          state.createError = null;
          state.createEventId = null;
          return;
        }
        state.createStatus = "failed";
        state.createError = action.payload ?? fallbackApiError;
      })
      .addCase(cancelBooking.pending, (state, action) => {
        state.cancelStatus = "pending";
        state.cancelError = null;
        state.cancelRequestId = action.meta.requestId;
        state.cancelBookingId = action.meta.arg;
        state.cancelAcceptedRequestId = null;
      })
      .addCase(cancelBooking.fulfilled, (state, action) => {
        if (state.cancelRequestId !== action.meta.requestId || state.cancelBookingId !== action.meta.arg) return;
        state.cancelStatus = "success";
        state.cancelError = null;
        state.cancelRequestId = null;
        state.cancelAcceptedRequestId = action.meta.requestId;
        state.bookings = state.bookings.map((booking) => booking.id === action.payload.id ? action.payload : booking);
        if (state.listingRequestId !== null) {
          state.listingRequestId = null;
          state.listingAcceptedRequestId = null;
          if (state.listingStatus === "pending") state.listingStatus = "idle";
        }
      })
      .addCase(cancelBooking.rejected, (state, action) => {
        if (state.cancelRequestId !== action.meta.requestId || state.cancelBookingId !== action.meta.arg) return;
        state.cancelRequestId = null;
        state.cancelAcceptedRequestId = null;
        if (action.meta.aborted) {
          state.cancelStatus = "idle";
          state.cancelError = null;
          state.cancelBookingId = null;
          return;
        }
        state.cancelStatus = "failed";
        state.cancelError = action.payload ?? fallbackApiError;
      })
      .addMatcher(isAuthenticationBoundaryAction, resetBookingState);
  },
});

export const {
  clearListingError,
  clearCreateError,
  clearCancelError,
  resetBookings,
  resetCreateBookingState,
  resetCancelBookingState,
} = bookingsSlice.actions;

export const selectBookings = (state: RootState): Booking[] => state.bookings.bookings;
export const selectListingStatus = (state: RootState): ApiStatus => state.bookings.listingStatus;
export const selectListingError = (state: RootState): ApiError | null => state.bookings.listingError;
export const selectCreateStatus = (state: RootState): ApiStatus => state.bookings.createStatus;
export const selectCreateError = (state: RootState): ApiError | null => state.bookings.createError;
export const selectCreateEventId = (state: RootState): string | null => state.bookings.createEventId;
export const selectCreateAcceptedRequestId = (state: RootState): string | null =>
  state.bookings.createAcceptedRequestId;
export const selectCancelStatus = (state: RootState): ApiStatus => state.bookings.cancelStatus;
export const selectCancelError = (state: RootState): ApiError | null => state.bookings.cancelError;
export const selectCancelBookingId = (state: RootState): string | null => state.bookings.cancelBookingId;
export const selectCancelAcceptedRequestId = (state: RootState): string | null =>
  state.bookings.cancelAcceptedRequestId;

export const selectBookingsStatus = selectListingStatus;
export const selectBookingsError = selectListingError;
export const selectCreateBookingStatus = selectCreateStatus;
export const selectCreateBookingError = selectCreateError;
export const selectCancelBookingStatus = selectCancelStatus;
export const selectCancelBookingError = selectCancelError;

export const bookingsReducer = bookingsSlice.reducer;
