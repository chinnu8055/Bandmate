# BandMate web app

BandMate is a responsive React client for the musician and band collaboration API. It uses React Router for navigation, an authentication context for the current safe user, Axios for API calls, and Lucide icons. The dark olive and lime design system is defined with reusable CSS variables in `src/index.css`; shared page, status, loading, and empty-state components live in `src/components/`.

## Run locally

1. Start the backend from `server/` using its instructions in `server/README.md` and make sure MongoDB is available.
2. From `client/`, copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the backend API base URL (default `http://localhost:5000/api`).
3. Install dependencies if needed with `npm install`.
4. Start Vite with `npm run dev`, then open the local address it prints.
5. Check the client with `npm run lint` and create a production bundle with `npm run build`.

From the repository root, the equivalent verification commands are `npm --prefix client run lint` and `npm --prefix client run build`.

For the Vercel frontend project, set `VITE_API_BASE_URL` to the deployed backend API URL, including `/api` (for example, `https://bandmate-api.vercel.app/api`). This is a Vite build-time variable, so rebuild and redeploy after changing it. Configure the backend's `CLIENT_URL` to the frontend origin.

## Frontend architecture

- `src/api/client.js` creates the shared Axios client, reads `VITE_API_BASE_URL`, attaches the saved bearer JWT, and clears the local session and dispatches a session-expired event on API `401` responses.
- `src/auth/` contains the auth context/provider, `useAuth` hook, and protected route. The provider restores the current profile through `GET /api/users/me`; `login` and `register` store only the JWT and backend-returned safe user object. There is no refresh-token endpoint, so an expired token is cleared when the API returns `401`.
- `src/components/` contains the signed-in navigation shell and reusable page headers, feedback, status badges, empty states, and loading indicators.
- `src/pages/` contains public landing and auth pages plus the signed-in dashboard, discovery, musician profile, profile settings, openings, collaborations, and auditions experiences.
- CSS variables in `src/index.css` define the requested dark/olive/lime palette and accessible focus treatment; responsive page, card, and navigation layouts live in `src/App.css`.

The client uses local component state for page data and forms, with the auth context as the shared session source. API data is fetched from the backend; the interface does not use mocked success responses or hardcoded profiles/openings.

## Authentication and navigation

Registration calls `POST /api/auth/register` with `name`, `email`, `password`, and selected `role` (`musician` or `band`), then uses the returned `{ token, user }`. Login calls `POST /api/auth/login` with email/password and receives the same shape. Requests to protected routes include `Authorization: Bearer <token>`. Protected pages redirect signed-out visitors to login; role-specific controls are shown only to the appropriate role, and the backend remains the source of authorization truth. On a server `401`, the API client clears the saved token/user and returns the visitor to login. Profile edits refresh the safe profile from `GET /api/users/me`.

## Musician workflow

1. Create a musician account and complete your public profile at **Profile settings**. The update uses `PUT /api/users/me`; editable fields are name, bio, skills, genres, location, experience, availability, and portfolio links.
2. Use **Discover musicians** to search the actual `GET /api/musicians` skill, genre, location, and availability filters. Open a public profile through `GET /api/musicians/:id`.
3. Browse live band positions at `GET /api/openings`. Apply through `POST /api/collaborations/openings/:id/applications`; your application appears with other requests from `GET /api/collaborations/me`.
4. Review band invitations in **Collaborations**. Accept or reject a pending invitation with `PATCH /api/collaborations/:id/respond`.
5. Review audition details under **Auditions** after a band schedules a session for an accepted collaboration.

## Band workflow

1. Create a band account and set up its profile.
2. Discover musicians and send invitations from their public profile or musician card. The invitation API is `POST /api/collaborations/invitations` with `{ musicianId, message }`.
3. Create and manage live openings from **Band openings**. The client calls `POST /api/openings`, `PUT /api/openings/:id`, and `PATCH /api/openings/:id/close`.
4. Review musician applications under **Collaborations**. Applications are received by the opening's band; only that band can accept or reject them. Musicians respond to invitations. Both use `PATCH /api/collaborations/:id/respond` with `{ status: "accepted" | "rejected" }`.
5. Schedule auditions only for accepted collaborations through `POST /api/collaborations/:id/audition`. Reschedule using `PUT /api/collaborations/:id/audition`; cancel or complete using the corresponding `PATCH /api/collaborations/:id/audition/cancelled` or `/completed` action. The backend enforces ownership, role, and lifecycle rules.

## Data and scope notes

Dashboards and audition lists are derived from the current user's actual `GET /api/collaborations/me` response. Discovery and opening filters follow backend support; the UI does not claim unsupported pagination or private band-opening management. Closed openings are no longer returned by the public opening list because that backend route lists open positions only. Musician and opening reads use the public fields returned by the server, not email or password data.

Messaging, payments, and additional notification systems are not part of this client.
