# Architecture

## Request path

```mermaid
flowchart TB
    subgraph Browser["Student / lecturer device"]
        SPA["React single-page app<br/>S3 + CloudFront"]
        GPS["Browser geolocation"]
        CAM["Phone camera (QR scan)"]
    end

    subgraph AWS["AWS, eu-central-1"]
        CF["CloudFront distribution"]
        S3["S3 bucket (private, OAC)"]
        COG["Cognito user pool<br/>groups: lecturers, students"]
        APIGW["API Gateway (REST, /prod)"]
        L1["Lambda: session<br/>create / close / list / get"]
        L2["Lambda: checkin<br/>auth + distance check"]
        L3["Lambda: attendance<br/>list / export CSV"]
        DDB[("DynamoDB<br/>sessions, attendance<br/>encrypted at rest")]
        SES["SES: absence e-mail"]
        CW["CloudWatch<br/>metrics + alarm"]
        EB["EventBridge (scheduled)"]
    end

    SPA -->|HTTPS| CF --> S3
    SPA -->|login| COG
    SPA -->|HTTPS + ID token| APIGW
    APIGW --> L1 & L2 & L3
    L1 & L2 & L3 --> DDB
    L3 -->|signed upload| S3
    EB --> L1 --> SES
    L1 & L2 & L3 --> CW
    GPS --> SPA
    CAM --> SPA
```

## Data model

`sessions`

| Key | Type | Notes |
| --- | --- | --- |
| `sessionId` (PK) | string | |
| `lecturerId` | string | GSI `byLecturer` |
| `courseCode`, `courseTitle`, `room` | string | |
| `latitude`, `longitude`, `radiusMeters` | number | room position and tolerance |
| `code` | string | six-character check-in code, GSI `byCode` |
| `startedAt`, `endsAt` | string (ISO) | `endsAt` = start + duration |
| `status` | string | `active` / `closed` |

`attendance`

| Key | Type | Notes |
| --- | --- | --- |
| `sessionId` (PK) | string | |
| `studentId` (SK) | string | one record per student per session |
| `studentName`, `universityId` | string | copied at check-in time |
| `checkedInAt` | string (ISO) | |
| `distanceMeters`, `accuracyMeters` | number | evidence for the location check |

Putting `sessionId` + `studentId` in the key is what makes double check-in impossible without a read.

## Service model

- **PaaS** for identity (Cognito) and the managed database (DynamoDB): no servers to patch.
- **FaaS** for all business logic (Lambda behind API Gateway): scales per request and costs nothing while idle.
- **IaaS-lite / PaaS** for hosting the front end: S3 + CloudFront, a managed CDN in front of object storage.
- Deployment model: fully managed cloud, single region, no self-hosted servers.

## Security notes

- The S3 bucket blocks public access; CloudFront reads it through an origin access control.
- Cognito issues the token; API Gateway validates it with a Cognito authorizer before any Lambda runs, and the
  Lambda takes the user id from the token claims — never from the request body.
- Each Lambda has its own IAM role limited to the tables and actions it uses.
- DynamoDB and S3 use AWS-managed encryption keys (SSE); traffic is HTTPS end to end.
- Location is checked on the server: the client sends coordinates, the Lambda computes the distance and decides.

## Scaling story

Every layer is either serverless or a managed CDN. There is no instance to resize: API Gateway and Lambda
absorb a burst of concurrent check-ins at the start of a lecture. The load test in the report measures a
burst of check-in requests to show latency staying flat while concurrency rises.
