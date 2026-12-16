import toast from "react-hot-toast";
import { store } from "./store";
import {
  logout,
  selectAccessToken,
  selectIsAuthenticated,
  selectIsInitialized,
} from "../features/auth/authSlice";
import { getTokenExpiration } from "../utils/token.utils";

const MAX_TIMEOUT_MS = 2_147_483_647;

let activeCleanup: (() => void) | null = null;
let notifiedExpirationToken: string | null = null;

export function notifySessionExpiration(token: string): void {
  if (notifiedExpirationToken === token) {
    return;
  }

  notifiedExpirationToken = token;
  toast.error("Your session has expired. Please log in again.");
}

export function initializeSessionExpiration(): () => void {
  activeCleanup?.();

  let expirationTimer: number | null = null;
  let scheduledToken: string | null = null;
  let isCleanedUp = false;

  const clearExpirationTimer = (): void => {
    if (expirationTimer !== null) {
      window.clearTimeout(expirationTimer);
      expirationTimer = null;
    }
  };

  const scheduleTokenExpiration = (token: string | null): void => {
    clearExpirationTimer();
    scheduledToken = token;

    if (token === null) {
      notifiedExpirationToken = null;
    }

    if (isCleanedUp || token === null) {
      return;
    }

    const expiration = getTokenExpiration(token);
    if (expiration === null || expiration <= Date.now()) {
      scheduledToken = null;
      const state = store.getState();
      if (selectIsInitialized(state) && selectIsAuthenticated(state)) {
        notifySessionExpiration(token);
      }
      store.dispatch(logout());
      return;
    }

    const checkExpiration = (): void => {
      expirationTimer = null;

      if (
        isCleanedUp ||
        selectAccessToken(store.getState()) !== scheduledToken ||
        scheduledToken !== token
      ) {
        return;
      }

      const remainingLifetime = expiration - Date.now();
      if (remainingLifetime <= 0) {
        scheduledToken = null;
        const state = store.getState();
        if (selectIsInitialized(state) && selectIsAuthenticated(state)) {
          notifySessionExpiration(token);
        }
        store.dispatch(logout());
        return;
      }

      expirationTimer = window.setTimeout(
        checkExpiration,
        Math.min(remainingLifetime, MAX_TIMEOUT_MS),
      );
    };

    checkExpiration();
  };

  const unsubscribe = store.subscribe(() => {
    scheduleTokenExpiration(selectAccessToken(store.getState()));
  });

  const checkCurrentToken = (): void => {
    scheduleTokenExpiration(selectAccessToken(store.getState()));
  };

  const handleVisibilityChange = (): void => {
    if (document.visibilityState === "visible") {
      checkCurrentToken();
    }
  };

  window.addEventListener("focus", checkCurrentToken);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  const cleanup = (): void => {
    if (isCleanedUp) {
      return;
    }

    isCleanedUp = true;
    clearExpirationTimer();
    unsubscribe();
    window.removeEventListener("focus", checkCurrentToken);
    document.removeEventListener("visibilitychange", handleVisibilityChange);

    if (activeCleanup === cleanup) {
      activeCleanup = null;
    }
  };

  activeCleanup = cleanup;
  scheduleTokenExpiration(selectAccessToken(store.getState()));

  return cleanup;
}
