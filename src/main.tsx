import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import { store } from './app/store.ts'
import { initializeAuth } from './app/initializeAuth.ts'
import App from './App.tsx'

void initializeAuth().catch(() => {
  // Initialization resolves expected terminal auth outcomes. This safeguard
  // prevents an unexpected startup failure from becoming unhandled.
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
