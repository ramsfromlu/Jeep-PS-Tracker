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

## D015 - Per-user rate limits for user-generated content
The global API limiter (600/min per IP) is too coarse for posts that create rows. A separate limiter
allows 20 submissions per 10 minutes per authenticated user (`req.auth.userId`, falling back to IP)
on waiting requests, share links, ratings, crowd reports, reports, SOS and lost & found. Chat already
uses an indexed MySQL count so it cannot be bypassed by rotating IPs. The limit is configurable via
`USER_CONTENT_RATE_LIMIT_PER_10_MIN`. IP-only limits were rejected because campus NAT would throttle
every student together.

## D016 - Retention windows for Tier 1-3 data
`runRetentionCleanup()` removes expired refresh tokens immediately, notifications after 60 days,
waiting requests and share links after 7 days, archived announcements 30 days after `ends_at`, crowd
reports after 1 day, driver ratings after 180 days, closed lost & found after 90 days, and location
history after the configured 30 days. Open lost & found reports and active fare rules are never
pruned. These rows are operational or feedback data, not a legal ledger; keeping them forever would
grow the database without improving live features.

## D017 - Fare computed from route stop sequence
Fares are never stored per trip. Each route has one `fare_rules` row (base fare, per-stop fare,
discount percentages) and the calculator counts the stop-sequence delta. This avoids maintaining a
fare table for every stop pair and makes admin edits apply immediately. Discounts are capped at 100%
and the client never decides the final price.

## D018 - Server-side daily reminders in Asia/Manila
Preferences store a local wall-clock time (`HH:MM`) and weekdays; the backend job evaluates them in
Asia/Manila and uses a `last_sent_on` guard so a user gets at most one reminder per day even if the
job runs repeatedly. Client-side scheduling was rejected because phones are often locked or offline
at the reminder time.

## D019 - Data saver is client-side only
The toggle lives in AsyncStorage and hides the Leaflet WebView on Home/Track while reducing
nearest-jeepney polling from 25 s to 60 s. The backend contract is unchanged, so no server state or
extra endpoint is needed. Socket updates remain active because they are event-driven rather than
polling.

## D020 - Lost & found stays within the reporter/admin boundary
Students can only list their own reports (`/lost-found/mine`); admins see all reports and can reply
with a status and response. No public lost & found list was added, preventing strangers from harvesting
descriptions or student identities. The admin response is shown only to the original reporter.

## D021 - One read-only overview endpoint for dashboard cards
The reference-style dashboard needs aggregates that the existing read endpoints do not expose:
duty hours per route/status, trips by hour and by day per route for an arbitrary period, ranked top
stops, a global rating summary and a combined recent-activity list. Adding five separate endpoints
would duplicate the same date-window logic and force five round trips. Instead
`GET /api/v1/admin/analytics/overview?period=today|week|month|year` returns all of them in one
`{ data }` envelope. It uses only `db.select(...)` over existing tables, adds no migration, no new
dependency and no writes, and reuses the admin router's existing `requireAuth + requireRole('admin')`
guard. The requested period is applied in app code in Asia/Manila time so the tabs match the data.
Each `trips.byDay[].byRoute[]` entry carries its own `count`, so stacked bars use real per-route
totals instead of imitating them from a day total.

Boardings cannot be reported: `trips` has no stop id and there is no passenger table. "Top stops"
therefore ranks by **active waiting requests** first and attributes route trips to every stop in
`route_stops` as a secondary signal; both are labelled explicitly in the UI so nothing is inferred
as a boarding count. Ratings are thumbs up/down, not stars; the panel shows an up-vote percentage
and total, or a clean empty state when no ratings exist.

## D022 - Hand-written SVG/CSS charts instead of a chart library
The reference-style dashboard needs arcs, stacked bars and a sparkline, but adding a general chart
library would ship a large dependency for three small visuals. These are implemented as local
React components in `admin/src/components/charts.tsx` using SVG paths and CSS flex heights only.
They take real aggregate values from the D021 overview endpoint (or live counts), carry an
`aria-label` plus a text summary for screen readers, and use theme CSS variables rather than
hardcoded colors. No new package is added to either workspace.

## Stop deletion
- Stops use soft delete via nullable \deleted_at\ on \stops\; all read queries filter \deleted_at IS NULL\.
- Safe delete is exposed as \DELETE /api/v1/admin/stops/:stopId\ and is blocked when the stop is referenced by any route (409 with route ids/names).
- Deletion runs in one transaction: remove stop alerts, then soft-delete the stop.
- Admin UI uses a confirmation modal and removes the stop from the list without a full reload.
