import { isAxiosError } from "axios"
import type { ApiError, ApiErrorResponse } from "../types/api.types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isRecord(value) || !isRecord(value.error)) {
    return false
  }

  return (
    typeof value.error.code === "string" &&
    typeof value.error.message === "string"
  )
}

export function normalizeApiError(error: unknown): ApiError {
  if (!isAxiosError(error)) {
    return {
      code: "UNKNOWN_ERROR",
      message: "An unexpected error occurred.",
    }
  }

  if (!error.response) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return {
        code: "REQUEST_TIMEOUT",
        message: "The request timed out. Please try again.",
      }
    }

    return {
      code: "NETWORK_ERROR",
      message: "Unable to connect to the server.",
    }
  }

  if (isApiErrorResponse(error.response.data)) {
    return error.response.data.error
  }

  return {
    code: "API_ERROR",
    message: "The server returned an unexpected error.",
  }
}
