# Backend integration notes

This frontend targets the API Gateway only: `http://localhost:8080`.

## Browser origin and CORS

Run Next.js at `http://localhost:3000` and keep the gateway URL as `http://localhost:8080`. Do not mix `localhost` and `127.0.0.1`; the authentication cookies are host-scoped.

The inspected Auth Service `SecurityConfig` includes a wildcard origin while enabling credentials. For browser credentialed requests, configure an explicit allowed origin instead. The Gateway `CorsConfig` source also defines the CORS filter bean but does not currently carry a `@Configuration` annotation; ensure that bean is actually registered (or configure global CORS through the gateway properties). For local development, allow:

```text
http://localhost:3000
```

Keep `allowCredentials=true`. Allow the methods used by the API and these request headers:

```text
Authorization
Content-Type
Accept
Idempotency-Key
```

If a real CSRF token contract is added later, also allow the configured CSRF header. Do not use `Access-Control-Allow-Origin: *` with credentials.

## Authentication cookies

The Auth Service currently sets:

- `accessToken`: HttpOnly, path `/`, 15 minutes, SameSite=Lax, `secure=false` in the current development code.
- `refreshToken`: HttpOnly, path `/auth/refresh-token`, 7 days, SameSite=Lax, `secure=false` in the current development code.

The frontend sends requests with `withCredentials: true`. In production behind HTTPS, the backend must set `Secure` cookies and use a deliberate SameSite/domain policy. Keep both browser app and gateway on the same site when possible.

## CSRF

The inspected Auth Service and API Gateway Spring Security configurations currently disable CSRF. The Postman HTTP collection does not include a CSRF header. Therefore the frontend does not fabricate a token or send a made-up CSRF header.

The Axios client has optional support for a readable CSRF cookie/header pair if you later enable CSRF. To activate it, expose a real CSRF token from the backend and set `NEXT_PUBLIC_CSRF_COOKIE` and `NEXT_PUBLIC_CSRF_HEADER` accordingly. Do not use an HttpOnly access cookie as a CSRF token.

## WebSocket

The Conversation Service's native STOMP endpoint is `/conversation/ws`. Its `WebSocketConfig` defaults `app.websocket.allowed-origins` to `http://localhost:3000`, which matches the local Next.js origin; keep that value aligned with your frontend origin. The gateway route maps the endpoint to the Conversation Service. Use:

```text
ws://localhost:8080/conversation/ws
```

The Java test client can set an `Authorization` header during the HTTP handshake; browser WebSocket APIs cannot set arbitrary handshake headers. The Conversation Service JWT filter does, however, accept the `accessToken` cookie as a fallback. The browser sends eligible cookies automatically for the same host, so the frontend uses that cookie for the WebSocket handshake.

STOMP client subscriptions:

- `/user/queue/messages`
- `/user/queue/message-status`
- `/user/queue/conversation-read`
- `/user/queue/presence`
- `/user/queue/errors`

Application destinations:

- `/app/conversations/sync`
- `/app/conversations/{conversationId}/messages`
- `/app/conversations/{conversationId}/messages/{messageId}/delivered`
- `/app/conversations/{conversationId}/messages/{messageId}/read`
- `/app/conversations/{conversationId}/read`

Heartbeat: 10 seconds outgoing, 20 seconds incoming. Reconnect delay: 5 seconds. The frontend resubscribes and requests synchronization after each connection.

## Idempotency

The supplied Postman HTTP collection marks 27 operations with `Idempotency-Key`. The frontend creates a fresh UUID for those logical mutations. Axios retains the header on a retried request. Do not reuse Postman's example values; they are sample keys, not application credentials.

## Frontend updates (December 2026)

- Theme selection is global and persisted in `localStorage` under `researchhub-theme`. Use the moon/sun control on the landing page, authentication screens or workspace top bar.
- Conversation bubbles explicitly render the current user's messages in blue and received messages in white. Conversation lists resolve participant names through the collaboration researcher directory.
- Researcher selection is name-first. The reusable `ResearcherPicker` loads the researcher directory and paper catalogue, filters by profile fields and research-paper title, and supplies the selected user's internal ID to the backend.
- Paper selection is title-first. `PaperPicker` resolves a selected title to the numeric `paperId` expected by the plagiarism and review endpoints.
- Plagiarism re-runs are selected by paper title in the UI. The frontend calls the latest-check endpoint to resolve the check ID required by `POST /plagiarism/check/{checkId}/rerun`.
- Admin user actions include lock/unlock, disable/enable, role changes and timed suspension. The current administrator is protected from locking, disabling or suspending their own account.
- The supplied Postman collection documents `PATCH /admin/users/{userId}/suspend` with a `days` body, but does not document an unsuspend route. The UI therefore does not fabricate an unsuspend request. Add the actual backend route and update the Postman collection before wiring that action.
- Review details now expose review dashboard/history, evaluation updates, editorial decisions, and attachment metadata/existence/download/URL/delete flows where an attachment ID is available.
- Paper details expose edit, status change, delete, manuscript delete, summary, metadata and author-paper lookup operations.
- Plagiarism history exposes admin-wide checks/statistics, per-paper checks/status, check details, reports, matches and extraction metadata.

## Additional profile and category reads

| Frontend feature          | Method | Gateway endpoint            |
| ------------------------- | ------ | --------------------------- |
| Current user's profile    | GET    | `/auth/me`                  |
| Research category details | GET    | `/research/categories/{id}` |

The profile view uses the authenticated user's response; it does not request another user's profile. The category directory links each category name to its detail page.
