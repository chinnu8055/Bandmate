# BandMate API

## Architecture

The API uses Express routers and controllers, a Mongoose `User` model, and shared validation, authentication, and error middleware. User roles are `musician` and `band`. Passwords are hashed with bcryptjs before storage and excluded from normal queries and JSON responses. Profile updates use an explicit field allowlist, so account role, email, and password cannot be changed through the profile endpoint.

Registration and login return a signed JWT and a safe user object. Send that token on authenticated requests as `Authorization: Bearer <token>`. JWT signing uses `JWT_SECRET` and optional `JWT_EXPIRES_IN` (defaults to `1h`). Copy `.env.example` to `.env` and configure `MONGODB_URI` and a long random JWT secret before starting the server.

For Vercel, configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` as backend environment variables. `CLIENT_URL` is the deployed frontend origin; the API also permits `http://localhost:5173` for local development. Database-backed routes connect on demand and reuse an existing Mongoose connection across warm serverless invocations; `/api/health` does not require MongoDB.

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

## Musician discovery and collaboration

All IDs in path and request fields must be valid MongoDB ObjectIds. Discovery and opening reads are public; creating or managing requests requires a bearer token. Responses contain public profile data only: musician reads omit email and password, and opening reads populate band name, bio, and location rather than account data.

### Find musicians

`GET /api/musicians` supports optional exact skill and genre matches, case-insensitive partial location matching, and availability filtering. Comma-separated skills and genres match any supplied value; results are capped at 100.

```text
GET /api/musicians?skill=guitar,piano&genre=jazz&location=austin&availability=available
```

`GET /api/musicians/:id` retrieves one musician's public profile. Band profiles and unknown IDs return `404`.

### Band openings

Only a band account can create, edit, or close openings. `GET /api/openings` lists open positions and accepts `skill`, `genre`, and `location` filters; `GET /api/openings/:id` retrieves an opening (including closed openings).

`POST /api/openings`:

```json
{
  "title": "Guitarist wanted",
  "description": "Join our band for live shows.",
  "skills": ["guitar"],
  "genres": ["rock"],
  "location": "Austin"
}
```

The server sets the owning band and initial `open` status. `PUT /api/openings/:id` accepts any subset of `title`, `description`, `skills`, `genres`, and `location`; only the owning band may edit an open opening. `PATCH /api/openings/:id/close` closes it; closing is one-way. New applications to a closed opening are rejected. Opening ownership is always taken from the authenticated account, never the request body.

### Applications and invitations

Musicians apply to open positions using `POST /api/collaborations/openings/:id/applications`:

```json
{ "message": "I would love to audition." }
```

The message is optional. A musician can apply only once to a given opening. Bands see applications in `GET /api/collaborations/me`; only the opening's band can respond.

Bands invite a musician with `POST /api/collaborations/invitations`:

```json
{
  "musicianId": "65f012345678901234567890",
  "message": "Would you be interested in joining our lineup?"
}
```

An invitation can be created only for an existing musician. A band can invite a given musician only once. Musicians see invitations in `GET /api/collaborations/me`; only the invited musician can respond.

The recipient accepts or rejects either kind of pending request with `PATCH /api/collaborations/:id/respond`:

```json
{ "status": "accepted" }
```

Only `accepted` and `rejected` are valid response statuses; requests can transition only once from `pending`. Repeat decisions return `409`; a non-recipient receives `403`. Band users only see collaborations associated with their band, and musicians only see their own.

### Auditions

Auditions belong to an accepted collaboration. Only its associated band can schedule, reschedule, cancel, or complete one. Scheduling requires a future ISO-8601 datetime; `location` and `notes` are optional.

`POST /api/collaborations/:id/audition` schedules an audition:

```json
{
  "scheduledAt": "2030-01-15T19:00:00.000Z",
  "location": "Studio A",
  "notes": "Bring your own instrument."
}
```

`PUT /api/collaborations/:id/audition` reschedules a currently scheduled audition and requires a new `scheduledAt` (it can also update `location` and `notes`). `PATCH /api/collaborations/:id/audition/cancelled` cancels a scheduled audition; `PATCH /api/collaborations/:id/audition/completed` marks it completed. Only scheduled auditions can be changed, and completed/cancelled auditions cannot be rescheduled through the update endpoint. After cancellation, the band may schedule a new audition for that accepted collaboration.

### Business and data model decisions

`Opening` stores the band owner and a one-way `open`/`closed` lifecycle. `Collaboration` represents both applications and invitations with a `type`, associated parties, optional opening, and a single `pending`/`accepted`/`rejected` response lifecycle. Compound unique indexes enforce one application per musician/opening and one invitation per band/musician, including concurrent requests. The receiver is determined by request type: the band receives applications and the musician receives invitations. Audition state is embedded in the collaboration so it cannot be detached from the accepted relationship. Shared JWT authentication, role guards, validators, and error handling are reused; no frontend, messaging, notifications, or payment behavior is included.

## Run and test

From this directory, install dependencies with `npm install`, start the API with `npm run dev`, and run automated tests with `npm test`. Authentication API tests start an isolated MongoDB using `mongodb-memory-server`; they do not connect to the configured development database. The health endpoint remains available at `GET /api/health`.
