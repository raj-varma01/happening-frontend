# Frontend

React + TypeScript + Vite frontend application.

## Prerequisites

- Node.js 20.19+ (or 22.12+)
- npm
- The backend API running at the URL configured by `VITE_API_BASE_URL`

## Setup

From the frontend directory, install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Update `VITE_API_BASE_URL` in `.env` if the backend is running at a different URL.

## Run locally

Start the Vite development server:

```bash
npm run dev
```

The app will be available at <http://localhost:5173>.

## Other commands

```bash
npm run build      # Type-check and create a production build
npm run preview    # Serve the production build locally
npm run lint       # Run ESLint
npm run test:e2e   # Run Playwright end-to-end tests
```

The E2E tests use `http://localhost:5173` by default. Set `E2E_FRONTEND_URL` to test against a different frontend URL.
