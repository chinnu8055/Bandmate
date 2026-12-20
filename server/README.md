# BandMate API

## Architecture

The API uses Express routers and controllers, a Mongoose `User` model, and shared validation, authentication, and error middleware. User roles are `musician` and `band`. Passwords are hashed with bcryptjs before storage and excluded from normal queries and JSON responses. Profile updates use an explicit field allowlist, so account role, email, and password cannot be changed through the profile endpoint.

Registration and login return a signed JWT and a safe user object. Send that token on authenticated requests as `Authorization: Bearer <token>`. JWT signing uses `JWT_SECRET` and optional `JWT_EXPIRES_IN` (defaults to `1h`). Copy `.env.example` to `.env` and configure `MONGODB_URI` and a long random JWT secret before starting the server.

Login is limited to 10 attempts per IP per 15-minute window in this server process; excess requests return `429` and a `Retry-After` header. This in-memory limit is per process and is not shared across multiple server instances, so production deployments should also enforce login throttling at a shared gateway or rate-limit store.

## Endpoints

### `POST /api/auth/register`

Required JSON fields: `name`, `email`, and `password` (8 to 72 UTF-8 bytes). Optional fields: `role` (`musician` or `band`), `bio`, `skills` (string array), `genres` (string array), `location`, `experience` (non-negative years), `availability` (`available`, `busy`, or `unavailable`), and `portfolioLinks` (array of absolute URLs).

```json
{
  "name": "Casey Example",
  "email": "casey@example.com",
  "password": "choose-a-long-password",
  "role": "musician",
  "skills": ["guitar"],
  "genres": ["jazz"],
  "location": "Austin",
  "experience": 4,
  "availability": "available",
  "portfolioLinks": ["https://example.com/music"]
}
```

Returns `201` with `{ "token": "...", "user": { ... } }`. Duplicate email addresses return a generic `409` response; invalid input returns `400`.

### `POST /api/auth/login`

```json
{
  "email": "casey@example.com",
  "password": "choose-a-long-password"
}
```

Returns `200` with the same token-and-user shape. Invalid credentials return `401` with a generic message.

### `GET /api/users/me`

Requires a bearer token. Returns `200` with `{ "user": { ... } }` for the authenticated account.

### `PUT /api/users/me`

Requires a bearer token. Accepts any subset of the editable profile fields: `name`, `bio`, `skills`, `genres`, `location`, `experience`, `availability`, and `portfolioLinks`. Attempts to include `role`, `email`, or `password` are rejected with `400`. Returns the updated safe user object.

Unauthenticated and invalid-token requests return `401`. The reusable `requireRole(...roles)` middleware rejects authenticated users outside the specified role set with `403` for future role-specific endpoints.

## Run and test

From this directory, install dependencies with `npm install`, start the API with `npm run dev`, and run automated tests with `npm test`. Authentication API tests start an isolated MongoDB using `mongodb-memory-server`; they do not connect to the configured development database. The health endpoint remains available at `GET /api/health`.
