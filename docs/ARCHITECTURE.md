# Architecture

Jeep PS Tracker is a three-client system for real-time jeepney tracking in a Philippine
student commuter context. Jeepneys have no fixed schedule: a jeepney becomes visible
only while its driver is on duty.

```
┌─────────────────────┐        HTTPS / WSS         ┌──────────────────────┐
│ Expo mobile (Student)│ ─────────────────────────▶ │  Express + Socket.IO │
│ Expo mobile (Driver) │ ◀───────────────────────── │  Node.js / TypeScript│
└─────────────────────┘   location / chat / alerts  └──────────┬───────────┘
                                                               │ SQL (mysql2)
┌─────────────────────┐        HTTPS / WSS                    │
│ React admin dashboard│ ─────────────────────────────────────┘
└─────────────────────┘                                ┌───────────────┐
                                                       │   MySQL 8     │
                                                       │ latest +      │
                                                       │ history + chat│
                                                       └───────────────┘
```

## Runtime components

| Component | Stack | Responsibility |
| --- | --- | --- |
| `backend` | Node 20+, Express 4, Socket.IO 4, Drizzle ORM, mysql2, Zod, JWT, Pino | REST API, socket fan-out, auth, duty lifecycle, ETA, alerts, push, cleanup jobs |
| `mobile` | Expo SDK 54, React Native 0.81, TypeScript, React Navigation, Leaflet-in-WebView, expo-location, expo-notifications | Student live map/chat/ETA; driver duty + background GPS + inbox + SOS |
| `admin` | React 19, Vite, TypeScript, Leaflet, socket.io-client | Driver approval, CRUD, live monitoring, reports, SOS, analytics |
| `MySQL 8` | InnoDB, utf8mb4 | Source of truth; latest location and append-only history are separate tables |

## Layering (backend)

```
routes (HTTP) → middleware (auth, role, validate) → controllers → services → repositories → Drizzle/MySQL
```

- Controllers only translate HTTP ↔ service calls.
- Services own business rules (duty eligibility, ETA, rate limits, permissions).
- Repositories own SQL; no SQL in controllers.
- Socket handlers reuse the same services as REST (single source of truth).
- Pure helpers (`geo`, `eta`, `tokens`) are independently unit-tested.

## Real-time flow

1. Driver app starts a background location task (`expo-location`, foreground service on
   Android) and POSTs points every ~10 s / 10 m. Failed points go to an AsyncStorage
   queue and are flushed in order (`POST /locations/batch`).
2. Backend validates the driver is approved, on duty and assigned to a jeepney, clamps
   timestamps, drops out-of-order points, upserts `latest_locations`, appends to
   `location_history` (throttled to one row per `LOCATION_HISTORY_MIN_INTERVAL_SECONDS`
   or 5 m of movement) and broadcasts `location:update` to `route:<id>`,
   `jeepney:<id>` and `admin:live`.
3. Student map subscribes to `route:<id>` over Socket.IO; the marker is animated on the
   client between points (no jumping). ETA is computed server-side from the latest point
   to the student's selected stop.
4. Duty go-online sets driver status, opens a `trips` row and pushes
   "a jeep is on duty" to students subscribed to the route. Duty go-offline closes the
   trip. A sweeper marks drivers offline when `last_seen_at` is older than
   `LOCATION_STALE_MINUTES`, closes their trip and broadcasts `jeepney:offline`.
5. Chat: REST send (reliable, rate-limited in MySQL), Socket.IO fan-out to the
   conversation room. Sent → delivered (recipient socket ack / REST fallback) → read.
   Push notifications are sent for offline recipients.

## Location data model

- `latest_locations`: exactly one row per jeepney, updated in place. Powers the map.
- `location_history`: append-only, indexed `(jeepney_id, recorded_at)`. Powers trip
  stats and admin history; cleaned daily after `LOCATION_HISTORY_RETENTION_DAYS`.
- Distance/ETA/geofence maths use the Haversine formula in application code (no PostGIS).

## Availability model

No timetable exists. `drivers.status` (`on_route`, `full`, `on_break`, `offline`) plus
`latest_locations.updated_at` decide what students see. `On break`/`Full` remain visible
with a status badge; stale drivers disappear automatically. When a route has no active
jeepney the UI shows "No jeepney on this route right now" and offers per-route
"notify me when a jeep goes on duty".

## ETA

`eta = haversine(jeep, stop) / speed`, where speed is the recent moving average of the
driver's accepted points (clamped 8–40 km/h, default 18 km/h) with a 1-minute dwell
penalty. This is deliberately simple and explainable for a student project; route
polyline distance is not assumed because drivers may deviate. Per-route typical trip
times are computed from completed `trips` (informational only).

## Security & privacy

- Access JWT (15 min) + rotating opaque refresh token (30 days, SHA-256 hashed at rest).
- Role guards: `student`, `driver`, `admin`. Drivers require admin approval before duty.
- Zod validation on every input; parameterised SQL via Drizzle; Helmet; CORS allow-list;
  rate limits on login and chat; body size limits.
- Location is only accepted while on duty, and only exposed for active/near-active
  jeepneys. History is admin/driver-owned. Students see driver display name only.
- Secrets are environment-only. `.env` is git-ignored.

## Deployment shape (free-tier friendly)

- Backend: Render/Railway/Fly free web service (Node), Socket.IO on same origin.
- MySQL: Aiven/PlanetScale-compatible MySQL 8 free tier (or Railway MySQL).
- Admin: static Vite build on Netlify/Vercel/Cloudflare Pages.
- Mobile: Expo EAS build (APK) — no Play Store requirement for a school project.
- OSM tiles provided by the default tile server; production deploy should use a
  tile provider with a usage policy or self-host tiles.
