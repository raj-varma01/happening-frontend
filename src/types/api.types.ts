export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiErrorResponse {
  error: ApiError;
}

export type ApiStatus = "idle" | "pending" | "success" | "failed";
