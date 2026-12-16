# ResearchHub — Final Year Research Platform

A Next.js + TypeScript frontend for the Final-Year-Project Spring Boot microservices.

## Requirements

- Node.js 20.9+
- npm 10+
- Backend services running and registered with Eureka
- API Gateway at `http://localhost:8080`

## Run

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000.

## Stack

Next.js App Router, TypeScript strict mode, Tailwind CSS v4, shadcn-style primitives (Radix UI), Axios, TanStack Query, React Hook Form, Zod, Zustand, STOMP.js, Lucide, Sonner.

## Backend contract

The HTTP route inventory in `src/lib/api/postman-contract.json` was generated from the supplied Postman Collection v2.1 export. The app uses the gateway only. The application envelope is unwrapped from `{ success, message, status, data, ... }`; direct-array and direct-object responses are also supported.

### Authentication

- `POST /auth/login` returns `data.authResponse.accessToken` and `data.userResponse`.
- Access and refresh cookies are set by the auth service (`accessToken`, `refreshToken`).
- `GET /auth/me` restores the current user after a browser refresh using the HTTP-only cookie.
- Refresh is attempted once after a 401 using `POST /auth/refresh-token`.
- Tokens are kept in memory only; they are not written to localStorage.
- The inspected Auth Service and API Gateway currently disable Spring Security CSRF. The client supports an optional configured CSRF header if the backend adds a real token contract later; it does not invent a CSRF token.

### Idempotency

For requests marked idempotent in the supplied Postman collection, the API client attaches a fresh UUID `Idempotency-Key`. A retry of the same Axios request retains the same header. The collection's literal example keys are not reused.

### Conversation WebSocket

Native WebSocket + STOMP at `/conversation/ws`. Browser clients cannot set arbitrary WebSocket handshake headers, so the HTTP-only `accessToken` cookie is sent by the browser to the same host (`localhost`) during the handshake. STOMP destinations and subscription queues are implemented from the Conversation Service and its Java test client.

### Notes

- Keep the browser origin at `http://localhost:3000` while developing against `localhost:8080` so the backend's current CORS allow-list matches.
- Do not use `127.0.0.1` for one side and `localhost` for the other; cookies are host-scoped.
- CSRF: both inspected Spring Security configurations currently call `csrf(...disable())`. If you enable CSRF later, expose a readable CSRF cookie or token endpoint and set the corresponding `NEXT_PUBLIC_CSRF_*` values.
- The gateway CORS list currently includes both `http://localhost:3000` and `*` with credentials; remove `*` from the backend configuration before production.

## Main screens

- Public landing page
- Login, registration, email verification, resend verification, forgot/reset password
- Workspace dashboard
- My research and discovery library, categories, create/upload/download, submission, assignment and publication actions
- Reviewer queue, review submission, attachments and administrator editorial decisions
- Plagiarism checks, reruns and report downloads
- Researcher discovery, collaboration requests and connections
- STOMP conversation client with presence, delivery/read receipts and synchronization
- Notifications and user administration
- Account settings and password changes

## API contract inventory

`src/lib/api/postman-contract.json` contains the 108 HTTP requests from the supplied Postman export, with methods, paths, idempotency markers, query parameter names and safe request/response field names. Example credentials and example values are deliberately excluded.

See `BACKEND-INTEGRATION.md` for cookie, CORS, CSRF, WebSocket and idempotency integration details.

### Recent interface improvements

- Global light/dark theme toggle (charcoal dark theme, persisted between visits).
- Researcher and paper pickers display human-readable names/titles while resolving backend IDs internally.
- Conversation sender messages are blue; received messages are white.
- Admin user controls now include styled lock/unlock, disable/enable, role changes and timed suspension, with self-lock/self-disable/self-suspend protection.
- Additional paper, review, plagiarism, notification and researcher-profile operations are exposed in their relevant screens.

## Profile, categories, and presentation improvements

- The signed-in user's profile is loaded from `GET /auth/me` and is available from the account control in the top bar at `/app/profile`.
- Research category names in the category directory link to `/app/research/categories/:id`, which loads details from `GET /research/categories/:id`.
- Notification, plagiarism, editorial dashboard, revision history, research summary, and manuscript metadata responses are rendered as readable UI fields and cards rather than raw JSON.
- Conversation ownership is resolved against the canonical `id` returned by `GET /auth/me`; outgoing messages align right in blue and incoming messages align left in white.
- Collaboration directory actions are disabled for the current user, existing connections, and pending requests. Incoming and outgoing requests resolve researcher names from their embedded user details or the researcher directory and display the corresponding researcher ID.
- The theme toggle renders identical initial markup on the server and client to avoid the `next-themes` hydration mismatch.

## Quality commands

```bash
npm install
npm run format
npm run lint
npm run typecheck
npm test
npm run build
```

A small Vitest suite covers conversation sender ownership, collaboration button states, and researcher display-name fallbacks.
