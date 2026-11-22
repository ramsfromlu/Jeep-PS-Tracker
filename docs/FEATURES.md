# Feature catalogue

Last updated: 2026-11-22

All features below are implemented end to end (database migration, REST endpoints, admin UI where
relevant, mobile UI, EN/FIL strings, tests and API docs). No fixed timetable or fixed vehicle count
is used anywhere: availability comes from drivers being on duty and broadcasting location.

## Baseline (Tiers 0–1 core)

| Feature | Implementation |
| --- | --- |
| Authentication and roles | JWT access (15 min) + rotating hashed refresh tokens; student/driver/admin roles |
| Background GPS | `expo-location` task, 10 s / 10 m cadence, offline queue, batch ingest |
| Live student map | Leaflet/OSM WebView, animated markers, ETA and arrival information |
| Chat | REST send, Socket.IO receipts (`sent`/`delivered`/`read`), typing, push notifications |
| Admin | CRUD, live map, approvals, stats, trips, SOS and report triage |
| Notifications | Expo push plus in-app mirror (`notifications`) |
| Favorites, stop alerts, route subscriptions | Server-side proximity evaluation with cooldown |

## Tier 1

### 1. Waiting request ("Naghihintay ako rito")

- **Migration:** `0002_waiting_requests.sql` — `waiting_requests` with 15-minute expiry, cancellation,
  and indexes on student, route/stop and expiry.
- **Backend:** `POST /waiting`, `DELETE /waiting/:id`, `GET /waiting/counts`,
  `POST /waiting/cleanup` (admin). One active request per student; counts feed the arrival board.
- **Mobile:** Home screen button creates and cancels a request; `ArrivalBoardScreen` shows live counts.
- **Admin:** Waiting counts are included in demand analytics.
- **Privacy/rate limits:** per-user submission limiter; expired rows are pruned by the retention job.
  Distance verification is intentionally soft (no student location is stored for this feature).

### 2. Arrival board per stop

- **Backend:** waiting counts + live jeepney ETA for the selected stop (`GET /routes/:id/live`).
- **Mobile:** `ArrivalBoardScreen` reachable from Home; shows jeepneys, ETA and number waiting.
- **Admin:** per-route monitoring on the Live Map and Analytics pages.

### 3. Announcements

- **Migration:** `0003_announcements.sql` — `announcements`, `announcement_reads` (cascade on delete).
- **Backend:** active list with per-user read state, admin `GET /announcements/all`, create, patch,
  delete and `POST /announcements/:id/read`.
- **Admin:** `AnnouncementsPage` with severity, optional route targeting, publish/archive and delete.
- **Mobile:** unread announcements appear as a Home banner; `AnnouncementsScreen` lists all items with
  severity badges, route targeting and mark-as-read.
- **Retention:** archived announcements older than 30 days past `ends_at` are deleted.

### 4. Share my trip

- **Migration:** `0004_share_links.sql` — opaque token, expiry, optional revocation.
- **Backend:** `POST /share`, `GET /share`, `DELETE /share/:id`, public `GET /share/:token`.
- **Mobile:** `ShareTripScreen` creates and revokes links with a configurable expiry. It is reachable
  from `TrackScreen` (jeepney + route context) and `JeepInfoScreen` (QR scan result).
- **Privacy:** token-only access (no user id exposed), expiring and revocable; expired/revoked links
  are removed by the retention job.

### 5. QR code per jeepney

- **Backend:** public `GET /jeepneys/:jeepneyId/public` returns plate, body number, capacity, route and
  driver first name/status only.
- **Admin:** `JeepneysPage` renders a client-side `jeep:<uuid>` QR code with the `qrcode` package.
- **Mobile:** `QrScanScreen` (`expo-camera`) scans the code and opens `JeepInfoScreen`.
- **Privacy:** no driver location or contact details are exposed by the public endpoint.

## Tier 2

### 6. Driver rating and feedback

- **Migration:** `0005_ratings_crowd.sql` — `driver_ratings` (up/down, optional comment and trip).
- **Backend:** `POST /ratings`, `GET /ratings/drivers/:driverId` aggregate; per-user submission limiter.
- **Mobile:** thumbs up/down and optional ride feedback on `TrackScreen`; aggregate shown with driver details.
- **Admin:** rating totals are surfaced in the driver daily summary and analytics views.
- **Retention:** ratings older than 180 days are removed.

### 7. Crowd report

- **Migration:** `0005_ratings_crowd.sql` — `crowd_reports` keyed by jeepney and reporter.
- **Backend:** `POST /crowd`, `GET /crowd/:jeepneyId` (most-reported level in the last 15 minutes).
- **Mobile:** roomy/half-full/packed report action on `TrackScreen`.
- **Admin:** crowd distribution appears on the Analytics page.
- **Retention:** reports older than one day are removed (only the last 15 minutes are aggregated).

### 8. Trip planner

- **Backend/mobile:** `TripPlannerScreen` uses `GET /routes` stop sequences, `GET /routes/:id/live` ETA
  and `POST /fare/calculate` to return stops-away, live jeepneys and a fare estimate.
- **Admin:** route stop ordering in `RoutesPage` is the source of truth for the planner.
- **No timetable:** results are live jeepneys only; "no live jeepney" is an explicit result state.

### 9. Fare info and calculator

- **Migration:** `0006_fare_lostfound.sql` — `fare_rules` (base fare, per-stop fare, discount percentages).
- **Backend:** `GET /fare`, admin `POST|PATCH|DELETE /fare`, `POST /fare/calculate` using route stop
  sequence; discounts for student/PWD/senior.
- **Admin:** `FarePage` CRUD form.
- **Mobile:** `FareCalculatorScreen` with route, boarding/alighting stop and passenger type.
- **Retention:** fare rules are configuration and are never pruned.

### 10. Data saver mode

- **Mobile:** `mobile/src/lib/preferences.ts` persists a boolean through `storageKeys.dataSaver`.
- **Behaviour:** hides the live WebView map on Home and Track and reduces nearest-jeepney polling
  from 25 s to 60 s; lists, badges and ETA text keep working.
- **Admin/backend:** no changes; the client simply requests fewer snapshots.

## Tier 3

### 11. Daily reminders

- **Migration:** `0007_reminders.sql` — `reminder_preferences` (enabled, `HH:MM`, Mon–Sun bitmask as
  `days_of_week`, `last_sent_on` guard).
- **Backend:** `GET/PUT /reminders/me`; `runReminderJob` runs every 60 s, evaluates Asia/Manila time and
  sends at most one notification per user per day.
- **Mobile:** `RemindersScreen` with enable toggle, time chips and weekday selection.
- **Notifications:** standard Expo push + in-app mirror, deep-linked to the reminder screen.

### 12. Driver daily summary

- **Backend:** `GET /drivers/me/summary?date=YYYY-MM-DD` aggregates trips, distance, active minutes,
  ratings and per-route breakdown from trips, location history and ratings.
- **Mobile:** summary card at the top of `TripsScreen` (today's trips, distance, duty time, ratings).
- **Admin:** the same information is available from driver/trip analytics.

### 13. Demand and coverage analytics

- **Backend:** `GET /admin/analytics/demand` returns 24 hourly waiting buckets, per-route waiting/trip
  counts, crowd distribution (24 h) and the number of open lost & found reports.
- **Admin:** `AnalyticsPage` renders hourly bars, crowd totals and a per-route demand table.
- **Privacy:** aggregates only; no individual student locations or messages are exposed.

### 14. Lost and found

- **Migration:** `0006_fare_lostfound.sql` — `lost_found` with status, admin response and reporter.
- **Backend:** `POST /lost-found`, `GET /lost-found/mine`, admin `GET /lost-found?status=` and
  `PATCH /lost-found/:id`; per-user submission limiter.
- **Admin:** `LostFoundPage` filters by status and responds with a claim location/message.
- **Mobile:** `LostFoundScreen` reports an item (optional route) and shows status plus admin response.
- **Retention:** closed reports older than 90 days are removed; open reports are retained.

## Cross-cutting controls

- **Rate limiting:** global API limiter (600/min), auth limiter (20/15 min), chat limiter (20/min,
  MySQL-backed), and per-user content limiter (20/10 min by default) on waiting requests, share links,
  ratings, crowd reports, reports, SOS and lost & found. Configured with
  `USER_CONTENT_RATE_LIMIT_PER_10_MIN`.
- **Retention job:** `runRetentionCleanup()` (daily plus on boot and via `npm run cleanup:history`)
  prunes expired refresh tokens, notifications, waiting requests, share links, archived announcements,
  crowd reports, ratings, closed lost & found and location history.
- **i18n:** every new mobile screen has English and Filipino strings in
  `mobile/src/i18n/translations.ts`.
- **Docs:** `docs/API.md`, `docs/DATABASE.md`, `docs/DECISIONS.md` and this file are updated together
  with each feature.
