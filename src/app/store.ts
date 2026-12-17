import { configureStore } from "@reduxjs/toolkit"
import { authReducer } from "../features/auth/authSlice"
import { dashboardReducer } from "../features/dashboard/dashboardSlice"
import { eventsReducer } from "../features/events/eventsSlice"
import { bookingsReducer } from "../features/bookings/bookingsSlice"
import { removeStoredAccessToken, storeAccessToken } from "../utils/session.utils"

export const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventsReducer,
    bookings: bookingsReducer,
    dashboard: dashboardReducer,
  },
  devTools: import.meta.env.DEV,
})

let previousAccessToken = store.getState().auth.accessToken

store.subscribe(() => {
  const currentAccessToken = store.getState().auth.accessToken

  if (currentAccessToken === previousAccessToken) {
    return
  }

  previousAccessToken = currentAccessToken

  if (currentAccessToken === null) {
    removeStoredAccessToken()
    return
  }

  storeAccessToken(currentAccessToken)
})

export type RootState = ReturnType<typeof store.getState>

export type AppDispatch = typeof store.dispatch
