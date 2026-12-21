# BandMate

BandMate is a MERN stack platform that helps musicians and bands find collaborators, share opportunities, and arrange auditions. Musicians can discover other players and apply for open positions; bands can publish openings, review applications, invite musicians, and manage auditions for accepted collaborations.

## The Problem

Finding the right people to make music with often depends on scattered social networks and informal word of mouth. BandMate brings musician profiles, band openings, applications, invitations, and audition scheduling into one place.

## Features

- Musician and band registration and login
- JWT-protected profile access and profile editing
- Musician discovery by skill, genre, location, and availability
- Public musician profiles with biography, skills, genres, experience, location, availability, and portfolio links
- Band opening creation, editing, closing, and browsing
- Musician applications and band-to-musician invitations
- Collaboration request acceptance and rejection by the intended recipient
- Audition scheduling, rescheduling, cancellation, and completion for accepted collaborations
- Role- and ownership-checked backend operations
- Responsive React interface with loading, empty, validation, error, and success states

Messaging, payments, and additional notification systems are not implemented.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, Lucide React, ESLint |
| Backend | Node.js, Express, ES modules, Mongoose, MongoDB, dotenv, CORS |
| Authentication and validation | bcryptjs, JSON Web Tokens, express-validator |
| API testing | Node.js test runner, Supertest, mongodb-memory-server |

## Architecture

The React application calls the Express API using a shared Axios client. The client attaches the bearer token to authenticated requests and clears the local session when the API returns `401`. React context provides session state; React Router protects signed-in routes, and the interface displays role-appropriate navigation and actions.

The backend is organized into routes, controllers, models, and middleware. Routes apply authentication, role checks, and input validation before invoking controllers. Controllers use Mongoose models and pass failures to centralized error handling. Authorization and ownership are enforced on the server; frontend role checks are not a security boundary.

```text
Bandmate/
├── client/
│   ├── src/
│   │   ├── api/          # Shared Axios client
│   │   ├── auth/         # Auth context, hook, and protected routes
│   │   ├── components/   # App shell and shared UI
│   │   ├── pages/        # Landing, auth, dashboard, discovery, and workflows
│   │   ├── App.css       # Responsive page and component styles
│   │   └── index.css     # Global styles and design tokens
│   ├── .env.example
│   └── package.json
└── server/
    ├── config/           # MongoDB connection
    ├── controllers/      # Request handlers
    ├── middleware/       # Authentication, authorization, validation, and errors
    ├── models/           # User, Opening, and Collaboration
    ├── routes/           # API route modules
    ├── tests/            # Isolated API tests
    ├── .env.example
    └── package.json
```

## Database Design

MongoDB stores three main document types:

- **User** (`users`): `role` (`musician` or `band`), `name`, unique `email`, bcrypt-hashed `password`, `bio`, `skills`, `genres`, `location`, `experience`, `availability`, and `portfolioLinks`. Passwords are excluded from normal queries and JSON responses.
- **Opening** (`openings`): owning band reference, title, description, required skills and genres, location, and `open`/`closed` status.
- **Collaboration** (`collaborations`): request type (`application` or `invitation`), band and musician references, optional opening reference, message, and `pending`/`accepted`/`rejected` status. Audition state is embedded in the collaboration and includes scheduled time, location, notes, and `scheduled`/`cancelled`/`completed` status.

Compound unique indexes prevent duplicate applications by the same musician to an opening and duplicate invitations from a band to a musician. Auditions require an accepted collaboration.

## Installation and Execution

### Prerequisites

- A supported Node.js and npm installation
- MongoDB

The API tests use an isolated in-memory MongoDB; running the application itself requires a MongoDB instance.

### 1. Configure and run the backend

From the repository root:

```bash
cd server
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`. Set the values in `.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/bandmate
JWT_SECRET=<replace-with-a-long-random-secret>
JWT_EXPIRES_IN=1h
CLIENT_URL=http://localhost:5173
```

Keep `.env` private; do not commit real credentials or secrets.

Install dependencies and start the API:

```bash
npm install
npm run dev
```

The API listens on port `5000` by default. CORS allows the Vite development origin and the origin configured by `CLIENT_URL`.

### 2. Configure and run the frontend

In another terminal:

```bash
cd client
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`. Set the API base URL if needed:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a musician or band account through the app to use authenticated features.

### Deploy to Vercel

Deploy the `server/` and `client/` directories as separate Vercel projects. Set `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` (optional), and `CLIENT_URL` in the backend project's environment variables; `CLIENT_URL` must be the deployed frontend origin, such as `https://bandmate.vercel.app`. Set `VITE_API_BASE_URL` in the frontend project's environment variables to the deployed backend API URL ending in `/api`, such as `https://bandmate-api.vercel.app/api`. Vite embeds this value at build time, so redeploy the frontend after changing it. Keep credentials only in Vercel's environment settings, not in source files.

## API Overview

The API base path is `/api`. Authenticated requests use:

```text
Authorization: Bearer <JWT>
```

Successful responses use resource objects such as `{ "user": ... }`, `{ "opening": ... }`, or `{ "collaborations": [...] }`. Authentication returns `{ "token": "...", "user": ... }`. Errors return JSON. Validation failures use `400`, unauthenticated requests use `401`, forbidden actions use `403`, missing resources use `404`, duplicate requests use `409`, and login throttling uses `429`.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Health response |
| `POST /api/auth/register` | Public | Register musician or band; return token and safe user |
| `POST /api/auth/login` | Public | Log in; return token and safe user |
| `GET /api/users/me` | Bearer token | Read the current user profile |
| `PUT /api/users/me` | Bearer token | Update allowed profile fields |
| `GET /api/musicians?skill=&genre=&location=&availability=` | Public | Discover musicians |
| `GET /api/musicians/:id` | Public | Read a musician's public profile |
| `GET /api/openings?skill=&genre=&location=` | Public | Browse open positions |
| `GET /api/openings/:id` | Public | Read an opening |
| `POST /api/openings` | Band | Create an opening |
| `PUT /api/openings/:id` | Owning band | Edit an open opening |
| `PATCH /api/openings/:id/close` | Owning band | Close an opening |
| `POST /api/collaborations/openings/:id/applications` | Musician | Apply to an open position |
| `POST /api/collaborations/invitations` | Band | Invite a musician |
| `GET /api/collaborations/me` | Bearer token | List signed-in user collaborations |
| `PATCH /api/collaborations/:id/respond` | Intended recipient | Accept or reject a pending request |
| `POST /api/collaborations/:id/audition` | Owning band | Schedule an accepted collaboration audition |
| `PUT /api/collaborations/:id/audition` | Owning band | Reschedule a scheduled audition |
| `PATCH /api/collaborations/:id/audition/cancelled` | Owning band | Cancel a scheduled audition |
| `PATCH /api/collaborations/:id/audition/completed` | Owning band | Mark a scheduled audition complete |

## Example Requests

Register an account:

```json
{
  "name": "Casey Example",
  "email": "casey@example.com",
  "password": "<choose-a-password>",
  "role": "musician"
}
```

Create a band opening:

```json
{
  "title": "Guitarist wanted",
  "description": "Join our band for live shows.",
  "skills": ["guitar"],
  "genres": ["rock"],
  "location": "Austin"
}
```

Apply to an opening:

```json
{
  "message": "I would love to audition."
}
```

Accept or reject a request:

```json
{
  "status": "accepted"
}
```

Schedule an audition:

```json
{
  "scheduledAt": "2030-01-15T19:00:00.000Z",
  "location": "Studio A",
  "notes": "Bring your own instrument."
}
```

Registration requires a name, valid email, and password between 8 and 72 UTF-8 bytes. Profile updates allow `name`, `bio`, `skills`, `genres`, `location`, `experience`, `availability`, and `portfolioLinks`; `role`, `email`, and `password` cannot be changed through the profile endpoint. Opening creation requires title, description, and location. IDs are MongoDB ObjectIds. Audition dates must be future ISO-8601 datetimes.

## Screenshots

Screenshots have not been added to the repository yet. Add genuine captures here when available, for example:

### Landing Page
![Landing Page](screenshots/landing.png)

### Musician Dashboard
![Musician Dashboard](screenshots/discover.png)

### Band Dashboard
![Band Dashboard](screenshots/findband.png)

### Audition Management
![Audition Management](screenshots/audition.png)
I've assumed your landing page screenshot is named landing.png. Replace it with the actual filename and verify that each image matches its heading.
4. Verify screenshots are tracked by Git
git ls-files screenshots/
This confirms which screenshot files are included in GitHub commits.

## Testing

Recorded verification:

- `npm --prefix server test`
- `npm --prefix client run lint`
- `npm --prefix client run build`

The backend test suite covers isolated authentication/profile and collaboration APIs, musician discovery, openings, authorization, validation, request duplication, audition workflows, health, and CORS. Run these checks again from the project root after changes.

## Known Limitations and Future Enhancements

- The backend has no endpoint for listing all openings owned by the current band. The client filters the public open-opening list by owner, so a band cannot retrieve its already-closed openings through the current UI.
- Discovery and opening lists are capped at 100 results and do not provide pagination.
- Login throttling is in-memory and per server process; a multi-instance deployment should use a shared rate limiter.
- JWT sessions have no refresh or revocation endpoint. The client clears the session when the API responds with `401`.
- Automated tests cover backend APIs; no frontend test runner is currently configured.
- Screenshots are not yet checked in.
- Possible future work includes an owned-openings API, pagination, a shared production rate limiter, frontend automated tests, and deployment-specific configuration. Messaging, payments, and additional notification systems remain outside the current scope.

## Development Experience

The application was built incrementally, preserving existing behavior while adding and verifying each layer:

1. **Backend setup:** Established the Express/Mongoose ES-module foundation, database configuration, health endpoint, CORS policy, and centralized errors.
2. **Authentication and profiles:** Added musician/band accounts, bcrypt password hashing, JWT authentication, profile validation and authorization, and isolated API tests.
3. **Collaboration management:** Added musician discovery, band openings, applications, invitations, recipient-based decisions, and audition lifecycle management with ownership and status checks.
4. **Frontend development:** Replaced the Vite starter page with a responsive React application, role-aware navigation, API integration, dashboards, profile and discovery pages, openings, collaboration requests, and auditions.
5. **Final verification:** Ran backend API tests, frontend lint, and the Vite production build.

The frontend uses the implemented backend contracts; it does not introduce or assume additional server endpoints.