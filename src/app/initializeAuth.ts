import { setAccessTokenProvider, setUnauthorizedHandler } from "../api/axios";
import {
  fetchCurrentUser,
  logout,
  selectAccessToken,
  selectIsAuthenticated,
  selectIsInitialized,
  setInitialized,
  setRestoringToken,
} from "../features/auth/authSlice";
import { getStoredAccessToken } from "../utils/session.utils";
import { initializeSessionExpiration, notifySessionExpiration } from "./session";
import { store } from "./store";

let initializationPromise: Promise<void> | null = null;
let cleanupSessionExpiration: (() => void) | null = null;

async function restoreAuthentication(): Promise<void> {
  setAccessTokenProvider(() => store.getState().auth.accessToken);
  setUnauthorizedHandler(() => {
    const state = store.getState();
    const accessToken = selectAccessToken(state);
    if (accessToken !== null && selectIsInitialized(state) && selectIsAuthenticated(state)) {
      notifySessionExpiration(accessToken);
    }
    store.dispatch(logout());
  });

  cleanupSessionExpiration?.();
  cleanupSessionExpiration = initializeSessionExpiration();

  const storedAccessToken = getStoredAccessToken();

  if (storedAccessToken === null) {
    store.dispatch(setInitialized(true));
    return;
  }

  store.dispatch(setRestoringToken(storedAccessToken));
  await store.dispatch(fetchCurrentUser());
  store.dispatch(setInitialized(true));
}

export function initializeAuth(): Promise<void> {
  initializationPromise ??= restoreAuthentication().catch(() => {
    store.dispatch(setInitialized(true));
  });
  return initializationPromise;
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanupSessionExpiration?.();
    cleanupSessionExpiration = null;
  });
}
