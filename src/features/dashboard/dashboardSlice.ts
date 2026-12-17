import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import { isCancel } from "axios";
import { api } from "../../api/axios";
import type { RootState } from "../../app/store";
import { API_ENDPOINTS } from "../../constants/api.constants";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import { isTokenExpired } from "../../utils/token.utils";
import {
  clearCredentials,
  fetchCurrentUser,
  loginUser,
  registerUser,
  selectAccessToken,
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsInitialized,
  setCredentials,
  setRestoringToken,
} from "../auth/authSlice";
import type {
  AttendeeDashboardData,
  AttendeeDashboardResponse,
  OrganizerDashboardData,
  OrganizerDashboardResponse,
} from "./dashboard.types";

export interface DashboardState {
  organizerDashboard: OrganizerDashboardData | null;
  organizerDashboardStatus: ApiStatus;
  organizerDashboardError: ApiError | null;
  organizerDashboardRequestId: string | null;
  attendeeDashboard: AttendeeDashboardData | null;
  attendeeDashboardStatus: ApiStatus;
  attendeeDashboardError: ApiError | null;
  attendeeDashboardRequestId: string | null;
}

const initialState: DashboardState = {
  organizerDashboard: null,
  organizerDashboardStatus: "idle",
  organizerDashboardError: null,
  organizerDashboardRequestId: null,
  attendeeDashboard: null,
  attendeeDashboardStatus: "idle",
  attendeeDashboardError: null,
  attendeeDashboardRequestId: null,
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

const clearOrganizerDashboard = (state: DashboardState): void => {
  state.organizerDashboard = null;
  state.organizerDashboardStatus = "idle";
  state.organizerDashboardError = null;
  state.organizerDashboardRequestId = null;
};

const clearAttendeeDashboard = (state: DashboardState): void => {
  state.attendeeDashboard = null;
  state.attendeeDashboardStatus = "idle";
  state.attendeeDashboardError = null;
  state.attendeeDashboardRequestId = null;
};

const clearPrivateDashboards = (state: DashboardState): void => {
  clearOrganizerDashboard(state);
  clearAttendeeDashboard(state);
};

export const fetchOrganizerDashboard = createAsyncThunk<
  OrganizerDashboardData,
  void,
  { state: RootState; rejectValue: ApiError }
>(
  "dashboard/fetchOrganizerDashboard",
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
      const response = await api.get<OrganizerDashboardResponse>(
        API_ENDPOINTS.DASHBOARD.ORGANIZER,
        { signal },
      );

      return response.data.data;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
);

export const fetchAttendeeDashboard = createAsyncThunk<
  AttendeeDashboardData,
  void,
  { state: RootState; rejectValue: ApiError }
>(
  "dashboard/fetchAttendeeDashboard",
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

    if (currentUser?.role !== "ATTENDEE") {
      return rejectWithValue({
        code: "FORBIDDEN",
        message: "You are not authorized to perform this action",
      });
    }

    try {
      const response = await api.get<AttendeeDashboardResponse>(
        API_ENDPOINTS.DASHBOARD.ATTENDEE,
        { signal },
      );

      return response.data.data;
    } catch (error: unknown) {
      if (signal.aborted || isCancel(error)) {
        throw error;
      }

      return rejectWithValue(normalizeApiError(error));
    }
  },
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    resetOrganizerDashboard: clearOrganizerDashboard,
    resetAttendeeDashboard: clearAttendeeDashboard,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrganizerDashboard.pending, (state, action) => {
        state.organizerDashboardStatus = "pending";
        state.organizerDashboardError = null;
        state.organizerDashboardRequestId = action.meta.requestId;
      })
      .addCase(fetchOrganizerDashboard.fulfilled, (state, action) => {
        if (state.organizerDashboardRequestId !== action.meta.requestId) {
          return;
        }

        state.organizerDashboard = action.payload;
        state.organizerDashboardStatus = "success";
        state.organizerDashboardError = null;
        state.organizerDashboardRequestId = null;
      })
      .addCase(fetchOrganizerDashboard.rejected, (state, action) => {
        if (state.organizerDashboardRequestId !== action.meta.requestId) {
          return;
        }

        state.organizerDashboardRequestId = null;

        if (action.meta.aborted) {
          state.organizerDashboardStatus = "idle";
          state.organizerDashboardError = null;
          return;
        }

        state.organizerDashboardStatus = "failed";
        state.organizerDashboardError = action.payload ?? fallbackApiError;
      })
      .addCase(fetchAttendeeDashboard.pending, (state, action) => {
        state.attendeeDashboardStatus = "pending";
        state.attendeeDashboardError = null;
        state.attendeeDashboardRequestId = action.meta.requestId;
      })
      .addCase(fetchAttendeeDashboard.fulfilled, (state, action) => {
        if (state.attendeeDashboardRequestId !== action.meta.requestId) {
          return;
        }

        state.attendeeDashboard = action.payload;
        state.attendeeDashboardStatus = "success";
        state.attendeeDashboardError = null;
        state.attendeeDashboardRequestId = null;
      })
      .addCase(fetchAttendeeDashboard.rejected, (state, action) => {
        if (state.attendeeDashboardRequestId !== action.meta.requestId) {
          return;
        }

        state.attendeeDashboardRequestId = null;

        if (action.meta.aborted) {
          state.attendeeDashboardStatus = "idle";
          state.attendeeDashboardError = null;
          return;
        }

        state.attendeeDashboardStatus = "failed";
        state.attendeeDashboardError = action.payload ?? fallbackApiError;
      })
      // Logout dispatches clearCredentials. Invalidate requests at auth changes
      // so responses from a previous user cannot restore private dashboard data.
      .addMatcher(
        isAnyOf(
          clearCredentials,
          setCredentials,
          setRestoringToken,
          loginUser.pending,
          registerUser.pending,
          loginUser.fulfilled,
          registerUser.fulfilled,
          fetchCurrentUser.fulfilled,
          fetchCurrentUser.rejected,
        ),
        clearPrivateDashboards,
      );
  },
});

export const { resetOrganizerDashboard } = dashboardSlice.actions;

export const { resetAttendeeDashboard } = dashboardSlice.actions;

export const selectOrganizerDashboard = (state: RootState): OrganizerDashboardData | null =>
  state.dashboard.organizerDashboard;
export const selectOrganizerDashboardStatus = (state: RootState): ApiStatus =>
  state.dashboard.organizerDashboardStatus;
export const selectOrganizerDashboardError = (state: RootState): ApiError | null =>
  state.dashboard.organizerDashboardError;
export const selectAttendeeDashboard = (state: RootState): AttendeeDashboardData | null =>
  state.dashboard.attendeeDashboard;
export const selectAttendeeDashboardStatus = (state: RootState): ApiStatus =>
  state.dashboard.attendeeDashboardStatus;
export const selectAttendeeDashboardError = (state: RootState): ApiError | null =>
  state.dashboard.attendeeDashboardError;

export const dashboardReducer = dashboardSlice.reducer;
