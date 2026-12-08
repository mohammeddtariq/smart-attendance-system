# API contract

Everything the front end calls. The local mock in `mock/api.js` implements this exactly, so a request
that works against the mock should work against API Gateway without touching the front end.

Base URL: the stage URL of the API Gateway deployment, e.g.
`https://abc123.execute-api.eu-central-1.amazonaws.com/prod`.
Set it as `VITE_API_URL` at build time. All routes below are relative to that base.

Authentication: every route except `POST /auth/login` expects
`Authorization: Bearer <token>`. The token is issued by `POST /auth/login`.

All request and response bodies are JSON. Errors always look like:

```json
{ "error": "machine_readable_code", "message": "Text shown to the user." }
```

The front end keys its messages off `error`, so keep these codes stable.

---

## POST /auth/login

```json
{ "email": "mohammed.tariq@student.ecu.edu.eg", "password": "…" }
```

`200`

```json
{
  "token": "…",
  "user": {
    "id": "usr_std_1",
    "name": "Mohammed Tariq",
    "email": "mohammed.tariq@student.ecu.edu.eg",
    "role": "student",
    "universityId": "192200244"
  }
}
```

`role` is `lecturer` or `student`; the front end routes on it. `401 invalid_credentials` on a bad login.

If Cognito is used, the Lambda behind this route calls `AdminInitiateAuth`, reads the role from the user's
group (`lecturers` / `students`) and returns the ID token as `token`.

## POST /auth/logout

Revokes the token. `200 { "ok": true }`. The front end already drops its copy of the token.

## GET /auth/me

Returns the same user object as the login response. Used on page reload to restore the session.
`401 unauthenticated` when the token is missing or expired.

## GET /sessions — lecturer only

Sessions owned by the calling lecturer, newest first.

```json
[
  {
    "id": "ses_cloud_07",
    "lecturerId": "usr_lec_1",
    "lecturerName": "Dr. Amira Soliman",
    "courseCode": "SET 472",
    "courseTitle": "Cloud Computing",
    "room": "C Building · Room 204",
    "latitude": 30.0289,
    "longitude": 31.4937,
    "radiusMeters": 150,
    "code": "K7M4QP",
    "startedAt": "2026-12-06T08:05:00.000Z",
    "endsAt": "2026-12-06T08:55:00.000Z",
    "status": "active",
    "checkInCount": 3
  }
]
```

`status` is `active` or `closed`. The front end also treats a session as ended once `endsAt` has passed.

## POST /sessions — lecturer only

```json
{
  "courseCode": "SET 472",
  "courseTitle": "Cloud Computing",
  "room": "C Building · Room 204",
  "latitude": 30.0289,
  "longitude": 31.4937,
  "radiusMeters": 150,
  "durationMinutes": 45
}
```

`201` with the created session (same shape as above). The backend generates `id` and `code`.
`400 validation` when a required field is missing.

Suggested `code`: six characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, unique among open sessions.

## GET /sessions/{id}

Any signed-in user. Used by the QR landing page to show the course before check-in.

## POST /sessions/{id}/close — lecturer, owner only

Sets `status` to `closed`; check-in is refused afterwards. Returns the updated session.

## GET /sessions/{id}/attendance — lecturer, owner only

```json
[
  {
    "id": "att_1",
    "sessionId": "ses_cloud_07",
    "studentId": "usr_std_1",
    "studentName": "Mohammed Tariq",
    "universityId": "192200244",
    "checkedInAt": "2026-12-06T08:09:00.000Z",
    "distanceMeters": 18,
    "accuracyMeters": 9,
    "status": "present"
  }
]
```

Sorted by `checkedInAt`.

## GET /sessions/{id}/export — lecturer, owner only

`text/csv` with `Content-Disposition: attachment; filename="attendance-SET472-K7M4QP.csv"`.
Columns: `Student ID, Student name, Status, Checked in at, Distance (m), GPS accuracy (m)`.
The front end downloads whatever bytes come back, so the file name comes from the header.

## POST /checkin — student only

```json
{ "code": "K7M4QP", "latitude": 30.0289, "longitude": 31.4937, "accuracy": 9 }
```

`201`

```json
{
  "session": { "...": "session object" },
  "record": { "...": "attendance record" }
}
```

The **backend** decides:

| Case | Status | `error` |
| --- | --- | --- |
| Code matches no session | 404 | `invalid_code` |
| Session closed or past `endsAt` | 410 | `session_closed` |
| Student already marked present | 409 | `already_checked_in` |
| Missing coordinates | 400 | `location_required` |
| Distance > `radiusMeters` | 422 | `out_of_range` (include `distanceMeters`, `radiusMeters`) |

Distance is the haversine distance between the student's coordinates and the session's room coordinates.
The client never decides the outcome; it only displays the message.

## GET /me/attendance — student only

Attendance records of the calling student, newest first, each with the session it belongs to nested:

```json
[
  {
    "id": "att_1",
    "checkedInAt": "2026-12-06T08:09:00.000Z",
    "distanceMeters": 18,
    "session": {
      "id": "ses_cloud_07",
      "courseCode": "SET 472",
      "courseTitle": "Cloud Computing",
      "room": "C Building · Room 204",
      "startedAt": "2026-12-06T08:05:00.000Z"
    }
  }
]
```

---

## CORS

The front end is served from CloudFront on a different origin from API Gateway, so every route needs:

```
Access-Control-Allow-Origin: https://<cloudfront-domain>
Access-Control-Allow-Headers: authorization, content-type
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Expose-Headers: content-disposition
```

`content-disposition` must be exposed or the CSV download loses its file name.
A Lambda proxy integration should answer `OPTIONS` with 204.
