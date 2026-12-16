import { isTokenExpired } from "./token.utils";

const ACCESS_TOKEN_KEY = "event_app_access_token";

export function getStoredAccessToken(): string | null {
  try {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);

    if (token === null || isTokenExpired(token)) {
      if (token !== null) {
        sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      }

      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function storeAccessToken(token: string): void {
  try {
    if (isTokenExpired(token)) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      return;
    }

    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Browser storage may be unavailable or reject access.
  }
}

export function removeStoredAccessToken(): void {
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Browser storage may be unavailable or reject access.
  }
}
