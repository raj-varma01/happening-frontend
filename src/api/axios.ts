import axios, { isAxiosError } from "axios"
import { API_ENDPOINTS } from "../constants/api.constants"

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim()
let accessTokenProvider: () => string | null = () => null
let unauthorizedHandler: () => void = () => {}

if (!baseURL) {
  throw new Error(
    "VITE_API_BASE_URL is required to configure the API client.",
  )
}

try {
  const url = new URL(baseURL)

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Unsupported URL protocol")
  }
} catch {
  throw new Error(
    "VITE_API_BASE_URL must be a valid HTTP or HTTPS URL.",
  )
}

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
})

export function setAccessTokenProvider(provider: () => string | null): void {
  accessTokenProvider = provider
}

function resolveRequestUrl(
  requestUrl: string | undefined,
  requestBaseURL: string,
): URL | null {
  if (!requestUrl) {
    return new URL(requestBaseURL)
  }

  try {
    return new URL(requestUrl)
  } catch {
    try {
      const normalizedBaseURL = requestBaseURL.endsWith("/")
        ? requestBaseURL
        : `${requestBaseURL}/`

      return new URL(requestUrl.replace(/^\/+/, ""), normalizedBaseURL)
    } catch {
      return null
    }
  }
}

function resolveApiEndpointPath(endpoint: string): string {
  const normalizedBaseURL = baseURL.endsWith("/") ? baseURL : `${baseURL}/`

  return new URL(endpoint.replace(/^\/+/, ""), normalizedBaseURL).pathname
}

function isAuthenticationRequest(requestUrl: URL): boolean {
  return (
    requestUrl.pathname === resolveApiEndpointPath(API_ENDPOINTS.AUTH.LOGIN) ||
    requestUrl.pathname === resolveApiEndpointPath(
      API_ENDPOINTS.AUTH.REGISTER,
    )
  )
}

function isBackendRequest(
  requestUrl: URL | null,
  backendUrl: URL,
): requestUrl is URL {
  return requestUrl !== null && requestUrl.origin === backendUrl.origin
}

api.interceptors.request.use((config) => {
  const token = accessTokenProvider()
  const requestUrl = resolveRequestUrl(config.url, config.baseURL ?? baseURL)
  const backendUrl = new URL(baseURL)

  if (
    !isBackendRequest(requestUrl, backendUrl) ||
    isAuthenticationRequest(requestUrl)
  ) {
    return config
  }

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`)
  }

  return config
})

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error)
    }

    const requestUrl = resolveRequestUrl(
      error.config.url,
      error.config.baseURL ?? baseURL,
    )
    const backendUrl = new URL(baseURL)

    if (!isBackendRequest(requestUrl, backendUrl) || isAuthenticationRequest(requestUrl)) {
      return Promise.reject(error)
    }

    const authorization = error.config.headers?.get("Authorization")
    const currentToken = accessTokenProvider()

    if (
      typeof authorization !== "string" ||
      !authorization.startsWith("Bearer ") ||
      !currentToken ||
      authorization !== `Bearer ${currentToken}`
    ) {
      return Promise.reject(error)
    }

    unauthorizedHandler()

    return Promise.reject(error)
  },
)
