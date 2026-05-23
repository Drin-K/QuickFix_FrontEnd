# QuickFix Frontend

QuickFix Frontend is the React application for the QuickFix marketplace, a platform where clients can discover home-service providers, book services, review providers, manage favorites, and communicate through conversations. Providers use the same application to set up their profile, manage availability, publish services, handle bookings, upload verification documents, and receive messages from clients. Admin users use the admin area to monitor platform activity and review provider/service data.

This repository contains only the frontend application. It is intentionally separated from the backend and communicates with the server only through REST API calls.

## Tech Stack

- React
- TypeScript
- Vite
- React Router
- React Context API for auth/session state
- Plain CSS modules/files for layout, components, and pages

## Architecture

The frontend is a single-page application built with Vite. It does not access the database directly. All data is loaded through the backend API configured by `VITE_API_URL`.

Main responsibilities:

- Public marketplace pages for categories, services, provider profiles, and service details
- Client flows for bookings, favorites, profile, AI assist, and conversations
- Provider flows for setup, verification, services, availability, bookings, and conversations
- Admin flows for dashboard, providers, clients, and services
- Auth/session management using `AuthProvider` and `useAuth`
- API communication through the shared API client in `src/api/api.ts`

## Project Structure

```text
src/
  api/              Shared API client and user API helpers
  components/       Reusable UI and domain components
  contexts/         React Context API providers and hooks
  hooks/            Custom React hooks
  layouts/          Public, auth, client, provider, and admin layouts
  pages/            Route-level pages
  routes/           App routes and route guards
  services/         Frontend service wrappers for API calls
  styles/           Global, layout, and component styles
  types/            Shared frontend TypeScript types
  utils/            Auth storage and formatting helpers
```

## Environment

Create a `.env` file in the repository root:

```bash
VITE_API_URL=http://localhost:3001/api
```

The value must point to the backend API prefix. For local development, the backend usually runs on port `3001` and exposes REST endpoints under `/api`.

## Local Setup

Requirements:

- Node.js 20+
- npm
- Running QuickFix backend

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The Vite dev server usually runs at:

```text
http://localhost:5173
```

## Available Scripts

```bash
npm run dev
```

Starts the local Vite development server.

```bash
npm run build
```

Runs TypeScript checks and creates the production build.

```bash
npm run preview
```

Serves the production build locally.

```bash
npm run typecheck
```

Runs TypeScript checks without building.

```bash
npm run lint
```

Runs ESLint.

```bash
npm run format
```

Formats the project with Prettier.

## Auth And Session

The application uses React Context API for authentication/session state:

- `src/contexts/AuthContext.tsx`
- `src/contexts/auth-context.ts`
- `src/contexts/useAuth.ts`

The context keeps the React UI synchronized with the persisted auth session. The low-level persistence still lives in `src/utils/auth.ts`, which stores:

- access token
- authenticated user
- active tenant id

Route guards use this context:

- `ProtectedRoute`
- `PublicRoute`
- `RoleRoute`

This keeps login, register, logout, role-based navigation, and chat launcher visibility synchronized without requiring a page reload.

## API Client

The shared API client is implemented in:

```text
src/api/api.ts
```

It handles:

- base API URL from `VITE_API_URL`
- JSON request/response handling
- bearer token authorization
- tenant header forwarding through `x-tenant-id` when available
- backend connection check through `/test-connection`

Most domain-specific calls are wrapped in files under `src/services/`.

## Main Features

Public users can:

- browse marketplace services
- search/filter services through the backend API
- view service details
- view public provider profiles
- register or log in

Clients can:

- manage profile data
- create and view bookings
- save favorite providers
- submit reviews
- use client AI assist
- chat with providers

Providers can:

- complete provider setup
- upload verification documents
- manage services
- manage availability
- view and update provider bookings
- chat with clients

Admins can:

- view dashboard statistics
- review providers
- review services
- review clients
- inspect provider details and verification status

## Conversations And Notifications

The frontend includes a conversations launcher for authenticated client/provider users. It displays unread conversation counts based on the number of counterparties with unread messages, not the raw number of individual messages.

The launcher is hidden for public users and removed after logout. When new unread messages arrive while the user is active, the UI updates and can play a short notification sound.

## CI

Frontend CI is configured in:

```text
.github/workflows/frontend-ci.yml
```

It runs:

- dependency install with `npm ci`
- lint
- production build

## Development Checklist

Before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run build
```

Also verify the app manually with the backend running:

- public service browsing
- login/register/logout
- protected routes
- client/provider/admin navigation
- conversations launcher

## Related Repository

Backend repository:

```text
QuickFix_Backend
```

The backend provides the REST API, PostgreSQL persistence, Swagger documentation, authentication, authorization, Redis caching, background jobs, OpenAI integration, and multi-tenancy.
