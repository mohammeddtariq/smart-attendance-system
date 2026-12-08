# Smart Attendance System

QR check-in with a location check for university lectures.
A lecturer opens a session and a QR code is issued for the room; students scan it on their phone, the
server compares their position with the room and records the attendance. The attendance sheet is live and
exports to CSV.

Course project for **SET 472 Cloud Computing** (Egyptian Chinese University).

## Team

| Name | ID | Part |
| --- | --- | --- |
| Mohammed Tariq | 192200244 | Front end, repository, report |
| Mazen Abdallah | 192200149 | AWS core: Cognito, DynamoDB, Lambda, API Gateway |
| Adham Sameh | 192200161 | AWS delivery: S3 + CloudFront, CI/CD, SES, monitoring |

## What is in this repository

```
src/            React front end (login, lecturer dashboard, student check-in)
mock/           Local mock of the API, used only in development
docs/           API contract and architecture notes
```

The front end is a static single-page app. It is hosted on S3 behind CloudFront and talks to an API
Gateway endpoint. The mock in `mock/` reproduces that API so the pages can be built and demoed without
touching AWS.

## Run it locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173. With no `VITE_API_URL` set the app talks to the mock API that Vite serves on
`/api`, so nothing else needs to be running.

Test accounts (mock only):

| Role | Email | Password |
| --- | --- | --- |
| Lecturer (demo account, not a real person) | `lecturer@ecu.edu.eg` | `lecturer2026` |
| Student | `mohammed.tariq@student.ecu.edu.eg` | `student2026` |

The mock keeps data in memory: restarting the dev server resets it to the seeded lecture.

The rest of the class is seeded so the attendance sheet looks like a real lecture: `mazen.abdallah@`,
`adham.sameh@`, `karim.nour@`, `sara.elhady@`, `omar.zaki@`, `habiba.amin@`, `yousef.rami@` and
`nada.sherif@` (all `@student.ecu.edu.eg`, password `student2026`).

### Browsers and location

The browser only reveals location over HTTPS or on `localhost`. During the demo the site is on CloudFront,
which is HTTPS. If you open the built files from `file://` or over plain HTTP on a LAN address, check-in
will fail with a location error.

### On phones

The dev server listens on `127.0.0.1` only, and a plain `http://192.168.x.x:5173` address is not a secure
origin, so the phone browser refuses to share its location there — that is the "Location permission was
denied" message, not a bug. Put the dev server behind a tunnel instead and open the HTTPS address on the
phone:

```bash
cloudflared tunnel --url http://localhost:5173     # or: npx localtunnel --port 5173
```

The QR code is built from the address the lecturer's browser is on, so the phone camera opens the same
tunnel URL and the check-in runs against the same server. The phone needs internet for the tunnel, and the
PC keeps the dev server running.

For trying the full flow on one machine: create a session as the lecturer with **Use my position**, then
open the QR link in a second browser window (or sign in as the student and type the code). Both actions
report the same machine position, so the distance check passes. To see the out-of-range path, clear the
latitude/longitude in the session form and enter coordinates a few hundred metres away.

## Wiring the real API

The only thing that changes is one build-time variable:

```bash
# .env
VITE_API_URL=https://xxxxxxxxxx.execute-api.eu-central-1.amazonaws.com/prod
```

Every request in `src/api/client.js` then goes to API Gateway. The contract the backend must implement is in
[`docs/API-CONTRACT.md`](docs/API-CONTRACT.md); the mock is a working reference implementation of it,
including the error codes the UI maps to messages.

Authentication is behind `POST /auth/login`. If Cognito is used, the Lambda for that route calls
`AdminInitiateAuth` and returns the ID token plus the role from the user's group. Nothing else in the
front end knows about Cognito, so a different token scheme only needs that route to match the contract.

## Build and host

```bash
npm run build     # output in dist/
```

Upload `dist/` to the S3 bucket and serve it through CloudFront. The app uses client-side routing, so the
distribution needs a custom error response:

| Setting | Value |
| --- | --- |
| HTTP error code | 403 and 404 |
| Response page path | `/index.html` |
| Response code | 200 |
| TTL | 0 |

Without that rule, opening `/lecturer` directly returns an S3 error instead of the app.

Headers worth setting on the distribution:

- `Content-Security-Policy` allowing `connect-src` to your API Gateway origin, plus `media-src 'self' blob:`
  for the camera preview.
- `Permissions-Policy: geolocation=(self), camera=(self)`.

## Project structure

```
src/
  api/client.js        fetch wrapper, token storage, error type
  auth/AuthContext.jsx session state, sign in / sign out
  components/          app shell, QR scanner
  hooks/useCheckIn.js  shared check-in flow (position → POST → result)
  lib/                 date formatting, geolocation, file download
  pages/               Login, LecturerSessions, SessionDetail, StudentHome, CheckIn
mock/
  api.js               routes, role checks, distance check, CSV export
  seed.js              demo students and one past lecture
docs/
  API-CONTRACT.md      request/response shapes the backend must match
  architecture.md      diagram, data model, service model
```
