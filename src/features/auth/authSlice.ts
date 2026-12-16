import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { api } from "../../api/axios";
import type { AppDispatch, RootState } from "../../app/store";
import { API_ENDPOINTS } from "../../constants/api.constants";
import type { ApiError, ApiStatus } from "../../types/api.types";
import { normalizeApiError } from "../../utils/error.utils";
import { removeStoredAccessToken } from "../../utils/session.utils";
import type {
  AuthPayload,
  CurrentUserResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  User,
} from "./auth.types";

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isInitialized: boolean;

  loginStatus: ApiStatus;
  loginError: ApiError | null;

  registerStatus: ApiStatus;
  registerError: ApiError | null;

  meStatus: ApiStatus;
  meError: ApiError | null;

  loginRequestId: string | null;
  registerRequestId: string | null;
  meRequestId: string | null;
  meAccessToken: string | null;
  credentialsRequestId: string | null;
  acceptedAuthRequestId: string | null;
  acceptedAuthOperation: "login" | "register" | null;
}

interface CredentialsPayload {
  user: User;
  accessToken: string;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isInitialized: false,
  loginStatus: "idle",
  loginError: null,
  registerStatus: "idle",
  registerError: null,
  meStatus: "idle",
  meError: null,
  loginRequestId: null,
  registerRequestId: null,
  meRequestId: null,
  meAccessToken: null,
  credentialsRequestId: null,
  acceptedAuthRequestId: null,
  acceptedAuthOperation: null,
};

const fallbackApiError: ApiError = {
  code: "UNKNOWN_ERROR",
  message: "An unexpected error occurred.",
};

export const registerUser = createAsyncThunk<
  AuthPayload,
  RegisterRequest,
  { rejectValue: ApiError }
>("auth/registerUser", async (request, { rejectWithValue, signal }) => {
  try {
    const response = await api.post<RegisterResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      request,
      { signal },
    );

    return response.data.data;
  } catch (error: unknown) {
    return rejectWithValue(normalizeApiError(error));
  }
});

export const loginUser = createAsyncThunk<
  AuthPayload,
  LoginRequest,
  { rejectValue: ApiError }
>("auth/loginUser", async (request, { rejectWithValue, signal }) => {
  try {
    const response = await api.post<LoginResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      request,
      { signal },
    );

    return response.data.data;
  } catch (error: unknown) {
    return rejectWithValue(normalizeApiError(error));
  }
});

export const fetchCurrentUser = createAsyncThunk<
  User,
  void,
  { state: RootState; rejectValue: ApiError }
>("auth/fetchCurrentUser", async (_, { getState, rejectWithValue, signal }) => {
  const accessToken = getState().auth.accessToken;

  if (accessToken === null) {
    return rejectWithValue({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }

  try {
    const response = await api.get<CurrentUserResponse>(
      API_ENDPOINTS.AUTH.ME,
      {
        signal,
      },
    );

    return response.data.data.user;
  } catch (error: unknown) {
    return rejectWithValue(normalizeApiError(error));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<CredentialsPayload>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isInitialized = true;
      state.loginRequestId = null;
      state.registerRequestId = null;
      state.meRequestId = null;
      state.meAccessToken = null;
      state.credentialsRequestId = null;
      state.acceptedAuthRequestId = null;
      state.acceptedAuthOperation = null;
    },
    setRestoringToken: (state, action: PayloadAction<string>) => {
      state.user = null;
      state.accessToken = action.payload;
      state.isInitialized = false;
      state.meStatus = "idle";
      state.meError = null;
      state.loginRequestId = null;
      state.registerRequestId = null;
      state.meRequestId = null;
      state.meAccessToken = null;
      state.credentialsRequestId = null;
      state.acceptedAuthRequestId = null;
      state.acceptedAuthOperation = null;
    },
    clearCredentials: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isInitialized = true;
      state.loginStatus = "idle";
      state.loginError = null;
      state.registerStatus = "idle";
      state.registerError = null;
      state.meStatus = "idle";
      state.meError = null;
      state.loginRequestId = null;
      state.registerRequestId = null;
      state.meRequestId = null;
      state.meAccessToken = null;
      state.credentialsRequestId = null;
      state.acceptedAuthRequestId = null;
      state.acceptedAuthOperation = null;
    },
    setInitialized: (state, action: PayloadAction<boolean>) => {
      state.isInitialized = action.payload;
    },
    clearAuthErrors: (state) => {
      state.loginError = null;
      state.registerError = null;
      state.meError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state, action) => {
        state.registerStatus = "pending";
        state.registerError = null;
        state.registerRequestId = action.meta.requestId;
        state.credentialsRequestId = action.meta.requestId;
        state.acceptedAuthRequestId = null;
        state.acceptedAuthOperation = null;
        state.meRequestId = null;
        state.meAccessToken = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        if (
          state.registerRequestId !== action.meta.requestId ||
          state.credentialsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.registerStatus = "success";
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isInitialized = true;
        state.registerRequestId = null;
        state.loginRequestId = null;
        state.credentialsRequestId = null;
        state.acceptedAuthRequestId = action.meta.requestId;
        state.acceptedAuthOperation = "register";
        state.meRequestId = null;
        state.meAccessToken = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        if (
          state.registerRequestId !== action.meta.requestId ||
          state.credentialsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.registerStatus = "failed";
        state.registerError = action.payload ?? fallbackApiError;
        state.registerRequestId = null;
        state.loginRequestId = null;
        state.credentialsRequestId = null;
      })
      .addCase(loginUser.pending, (state, action) => {
        state.loginStatus = "pending";
        state.loginError = null;
        state.loginRequestId = action.meta.requestId;
        state.credentialsRequestId = action.meta.requestId;
        state.acceptedAuthRequestId = null;
        state.acceptedAuthOperation = null;
        state.meRequestId = null;
        state.meAccessToken = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        if (
          state.loginRequestId !== action.meta.requestId ||
          state.credentialsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.loginStatus = "success";
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isInitialized = true;
        state.loginRequestId = null;
        state.registerRequestId = null;
        state.credentialsRequestId = null;
        state.acceptedAuthRequestId = action.meta.requestId;
        state.acceptedAuthOperation = "login";
        state.meRequestId = null;
        state.meAccessToken = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        if (
          state.loginRequestId !== action.meta.requestId ||
          state.credentialsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.loginStatus = "failed";
        state.loginError = action.payload ?? fallbackApiError;
        state.loginRequestId = null;
        state.registerRequestId = null;
        state.credentialsRequestId = null;
      })
      .addCase(fetchCurrentUser.pending, (state, action) => {
        state.meStatus = "pending";
        state.meError = null;
        state.meRequestId = action.meta.requestId;
        state.meAccessToken = state.accessToken;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        if (
          state.meRequestId !== action.meta.requestId ||
          state.meAccessToken === null ||
          state.meAccessToken !== state.accessToken ||
          state.credentialsRequestId !== null
        ) {
          return;
        }

        state.meStatus = "success";
        state.user = action.payload;
        state.isInitialized = true;
        state.meRequestId = null;
        state.meAccessToken = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        if (state.meRequestId !== action.meta.requestId) {
          return;
        }

        state.meStatus = "failed";
        state.meError = action.payload ?? fallbackApiError;
        state.meRequestId = null;
        state.meAccessToken = null;
      });
  },
});

export const {
  setCredentials,
  setRestoringToken,
  clearCredentials,
  setInitialized,
  clearAuthErrors,
} = authSlice.actions;

export const logout = () => (dispatch: AppDispatch): void => {
  dispatch(clearCredentials());
  removeStoredAccessToken();
};

export const selectCurrentUser = (state: RootState): User | null => state.auth.user;
export const selectAccessToken = (state: RootState): string | null => state.auth.accessToken;
export const selectIsAuthenticated = (state: RootState): boolean =>
  state.auth.user !== null && state.auth.accessToken !== null;
export const selectIsInitialized = (state: RootState): boolean => state.auth.isInitialized;

export const authReducer = authSlice.reducer;
