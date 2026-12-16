import { configureStore } from "@reduxjs/toolkit"

type TemporaryRootState = Record<string, never>

// Replace this reducer when the first feature slice is implemented.
const temporaryRootReducer = (
  state: TemporaryRootState = {},
): TemporaryRootState => state

export const store = configureStore({
  reducer: temporaryRootReducer,
  devTools: import.meta.env.DEV,
})

export type RootState = ReturnType<typeof store.getState>

export type AppDispatch = typeof store.dispatch
