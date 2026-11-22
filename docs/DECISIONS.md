# Engineering decisions

Format: decision — rationale — alternatives rejected.

## D001 — Drizzle ORM + mysql2 instead of Prisma
Drizzle is SQL-first, has no native query-engine binary download, keeps MySQL enums and
composite indexes explicit, and makes the generated migrations readable in review.
Prisma was rejected for the extra codegen/binary footprint and less transparent SQL for
geospatial range queries. **MySQL 8 only; no PostGIS/Postgres features.**

## D002 — Leaflet in a WebView instead of react-native-maps
The project must be free-tier friendly for students. Google Maps on Android requires an
API key and billing account; `react-native-maps` without a key shows a blank map. A local
Leaflet page with OpenStreetMap tiles works on any Android device with zero keys, gives
full control over marker interpolation, and reuses the same map approach as the admin
dashboard. Trade-off: slight WebView overhead, mitigated by a static page and message bridge.
Production should use a tile provider with an explicit usage policy (or self-host).

## D003 — Messages sent over REST, delivered over Socket.IO
Sending over REST gives idempotent retries, clear HTTP errors, and offline queueing.
Socket.IO is used for fan-out and delivery/read receipts, with REST fallbacks
(`/delivered`, `/read`). Pure socket sends would complicate retries on weak connections.

## D004 — Rotating opaque refresh tokens, hashed at rest
Access tokens are short-lived JWTs (15 min). Refresh tokens are 64-hex random values,
stored as SHA-256 hashes, rotated on every refresh, and revocable. This limits damage from
a leaked database and supports logout-everywhere semantics per device.

## D005 — No Redis in the MVP
`latest_locations` is a one-row-per-jeepney MySQL table and comfortably serves the scale of
a barangay/school route. Chat rate limiting is enforced with an indexed `COUNT(*)` query
rather than an in-memory bucket, so it is correct across restarts. Redis can be added for
socket fan-out at scale; documented as a scaling path, not a requirement.

## D006 — Haversine + adaptive-speed ETA in application code
MySQL spatial functions are avoided to keep hosting portable. Straight-line distance is
honest for jeepneys that deviate from a fixed polyline; ETA uses the recent moving average
speed (clamped 8–40 km/h) with a dwell penalty. Route polylines are not faked in seed data.
Typical trip times from history are labelled informational, never a timetable.

## D007 — Duty-based presence, no schedule
There is deliberately no timetable or fixed fleet. Jeeps appear only while on duty.
`last_seen_at` + sweeper enforce auto-offline. Route "no jeepney" states and per-route
"notify me when on duty" subscriptions replace schedule information.

## D008 — UTC everywhere
DB stores `DATETIME(3)` UTC; API emits ISO-8601 with `Z`; mobile renders in Asia/Manila.
Server clamps client timestamps to ±2 minutes to handle phone clock skew.

## D009 — Monorepo with npm workspaces
Single install and shared scripts; TypeScript configs are per-package so Expo/metro never
inherits Node-only settings. Mobile remains independently buildable with Expo/EAS.

## D010 — English-first i18n with Filipino translations
All UI strings go through `react-i18next`; English is complete, Filipino is provided for
commuter/driver flows. Quick replies are localized. Additional languages can be added
without code changes.

## D011 — Background GPS via expo-location TaskManager
`startLocationUpdatesAsync` with an Android foreground service and a 10 s / 10 m cadence is
the best battery/reliability trade-off for a low-end phone. High accuracy is not requested
continuously; points with poor accuracy are retained for audit but excluded from ETA.
Offline queue is capped (500 points) and flushed oldest-first.

## D012 — Soft deletes for routes/stops/jeepneys
Admins disable rather than hard-delete domain records so historical trips/messages remain
valid. Drivers are rejected via `is_active=false`, not deleted.

## D013 — Server-side proximity alerts
Stop alerts are stored server-side and evaluated on location ingestion, so a student gets
"jeep is near your stop" push even with the app closed. Cooldown per alert prevents spam.
This is more reliable than a background geofence that requires the app to be running.

## D014 — In-app notification mirror
Every push is also inserted into `notifications` (last 30 shown). Push is best-effort;
the inbox gives students a fallback on devices without Google Play services.

## Stop deletion
- Stops use soft delete via nullable \deleted_at\ on \stops\; all read queries filter \deleted_at IS NULL\.
- Safe delete is exposed as \DELETE /api/v1/admin/stops/:stopId\ and is blocked when the stop is referenced by any route (409 with route ids/names).
- Deletion runs in one transaction: remove stop alerts, then soft-delete the stop.
- Admin UI uses a confirmation modal and removes the stop from the list without a full reload.
