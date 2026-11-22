# Database design (MySQL 8)

All primary keys are `CHAR(36)` UUIDs except append-only history/analytics rows which use
`BIGINT AUTO_INCREMENT`. All timestamps are UTC `DATETIME(3)`. Coordinates are
`DECIMAL(10,7)` (≈1 cm precision). The schema is managed by Drizzle Kit migrations in
`backend/drizzle/`.

## ERD

```mermaid
erDiagram
  USERS ||--o| DRIVERS : "driver profile"
  USERS ||--o{ REFRESH_TOKENS : has
  USERS ||--o{ NOTIFICATION_TOKENS : registers
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ FAVORITES : saves
  USERS ||--o{ ROUTE_SUBSCRIPTIONS : subscribes
  USERS ||--o{ STOP_ALERTS : watches
  USERS ||--o{ REPORTS : files
  USERS ||--o{ CONVERSATIONS : student
  DRIVERS ||--o{ CONVERSATIONS : driver
  DRIVERS ||--o{ TRIPS : drives
  DRIVERS ||--o{ SOS_ALERTS : raises
  DRIVERS }o--|| JEEPNEYS : "assigned"
  JEEPNEYS }o--|| ROUTES : serves
  ROUTES ||--o{ ROUTE_STOPS : contains
  STOPS ||--o{ ROUTE_STOPS : belongs
  JEEPNEYS ||--|| LATEST_LOCATIONS : "one live row"
  JEEPNEYS ||--o{ LOCATION_HISTORY : appends
  CONVERSATIONS ||--o{ MESSAGES : contains
  MESSAGES }o--|| USERS : sender
  REPORTS }o--o| DRIVERS : about
  REPORTS }o--o| JEEPNEYS : about
  SOS_ALERTS }o--|| JEEPNEYS : from
```

## Tables and indexes

### users
`id PK, email UNIQUE, phone, display_name, password_hash, role ENUM(student,driver,admin),
is_active BOOL, created_at, updated_at`
Indexes: `email` unique, `role`.

### refresh_tokens
`id PK, user_id FK→users CASCADE, token_hash CHAR(64) UNIQUE, expires_at, revoked_at NULL,
replaced_by_id NULL, user_agent, created_at`
Indexes: `token_hash` unique, `(user_id, expires_at)`.
Refresh tokens are opaque 64-hex random strings; only SHA-256 hashes are stored. Rotation
revokes the old token and links the replacement.

### drivers
`id PK, user_id FK→users CASCADE UNIQUE, license_no, jeepney_id FK→jeepneys SET NULL,
status ENUM(offline,on_route,full,on_break) default offline, is_approved BOOL,
approved_at, approved_by, last_seen_at, duty_started_at, seat_availability TINYINT NULL,
created_at, updated_at`
Indexes: `user_id` unique, `jeepney_id`, `(status, last_seen_at)`, `is_approved`.

### jeepneys
`id PK, plate_no UNIQUE, body_no, model, capacity, route_id FK→routes SET NULL,
is_active BOOL, created_at, updated_at`
Indexes: `plate_no` unique, `route_id`.

### routes
`id PK, code UNIQUE, name, description, origin, destination, color, is_active,
created_at, updated_at`
Index: `code` unique, `is_active`.

### stops
`id PK, name, lat, lng, is_active, created_at, updated_at`
Index: `(lat, lng)`.

### route_stops
`id PK, route_id FK CASCADE, stop_id FK CASCADE, sequence INT, unique(route_id, stop_id),
unique(route_id, sequence)`
Index: `stop_id`.

### latest_locations (one row per jeepney)
`jeepney_id PK FK→jeepneys CASCADE, driver_id FK→drivers CASCADE, route_id FK SET NULL,
lat, lng, speed, heading, accuracy, recorded_at, updated_at`
Indexes: `route_id`, `(route_id, updated_at)`, `driver_id`, `updated_at`.
Updated in place with `ON DUPLICATE KEY UPDATE` only when `recorded_at` is newer.

### location_history (append-only)
`id BIGINT PK AUTO_INCREMENT, jeepney_id FK CASCADE, driver_id FK CASCADE, route_id,
lat, lng, speed, heading, accuracy, recorded_at, created_at`
Indexes: `(jeepney_id, recorded_at)`, `(driver_id, recorded_at)`, `(recorded_at)`,
`(route_id, recorded_at)`.
Retention: daily job deletes rows older than `LOCATION_HISTORY_RETENTION_DAYS` (default 30)
in batches. Admin can inspect recent history.

### conversations
`id PK, student_id FK→users CASCADE, driver_id FK→drivers CASCADE,
jeepney_id FK SET NULL, route_id FK SET NULL, last_message_at, last_message_preview,
created_at, updated_at, UNIQUE(student_id, driver_id)`
Indexes: `(student_id, last_message_at)`, `(driver_id, last_message_at)`.
Exactly one conversation per student–driver pair.

### messages
`id PK, conversation_id FK CASCADE, sender_id FK→users, body TEXT, status ENUM(sent,delivered,read),
delivered_at, read_at, created_at`
Indexes: `(conversation_id, created_at)`, `(sender_id, created_at)`, `status`.
Chat rate limit: max 20 messages/minute/sender, enforced with an indexed `COUNT(*)` over
`(sender_id, created_at)` (works across instances, no Redis required).

### favorites
`id PK, student_id FK CASCADE, route_id FK CASCADE NULL, jeepney_id FK CASCADE NULL,
created_at`
Indexes: `student_id`, unique `(student_id, route_id)`, unique `(student_id, jeepney_id)`.

### route_subscriptions
`id PK, student_id FK CASCADE, route_id FK CASCADE, notify_on_duty BOOL default true,
created_at, UNIQUE(student_id, route_id)`

### stop_alerts
`id PK, student_id FK CASCADE, route_id FK CASCADE, stop_id FK CASCADE,
radius_meters INT default 600, last_notified_at NULL, created_at, UNIQUE(student_id, route_id, stop_id)`
Index: `(route_id, stop_id)` for the per-location fan-out lookup.

### trips
`id PK, driver_id FK CASCADE, jeepney_id FK CASCADE, route_id FK SET NULL,
status ENUM(active,completed), started_at, ended_at, distance_km DECIMAL(10,2),
point_count INT, created_at`
Indexes: `(driver_id, started_at)`, `(route_id, started_at)`, `status`.

### reports
`id PK, reporter_id FK CASCADE, driver_id FK SET NULL, jeepney_id FK SET NULL,
category ENUM(driver_behavior,overcharging,no_show,app_issue,other), description TEXT,
status ENUM(open,reviewing,resolved), admin_note, created_at, resolved_at`
Indexes: `status`, `(reporter_id, created_at)`.

### sos_alerts
`id PK, driver_id FK CASCADE, jeepney_id FK CASCADE, route_id FK SET NULL, lat, lng,
message, status ENUM(active,acknowledged,resolved), acknowledged_by FK→users SET NULL,
acknowledged_at, resolved_at, created_at`
Indexes: `(status, created_at)`, `driver_id`.

### notification_tokens
`id PK, user_id FK CASCADE, expo_token VARCHAR(255) UNIQUE, platform ENUM(android,ios),
created_at, updated_at`
Index: `user_id`.

### announcements
`id PK, title, message TEXT, severity ENUM(info,warning,urgent), route_id FK SET NULL,
starts_at, ends_at, is_active, created_at, updated_at`
Indexes: `(is_active, starts_at, ends_at)`, `route_id`.

### announcement_reads
`id PK, announcement_id FK CASCADE, user_id FK CASCADE, read_at, UNIQUE(announcement_id, user_id)`
Index: `user_id`.

### waiting_requests
`id PK, student_id FK CASCADE, route_id FK CASCADE, stop_id FK CASCADE,
expires_at, cancelled_at NULL, created_at`
Indexes: `student_id`, `(route_id, stop_id)`, `expires_at`.

### notifications (in-app mirror)
`id PK, user_id FK CASCADE, type VARCHAR, title, body, data JSON NULL, read_at NULL, created_at`
Index: `(user_id, created_at)`.
Every push sent to a user is also persisted here so the mobile app can render an inbox and
mark items read (`POST /notifications/read` marks all unread items for the caller).

### share_links
`id PK, user_id FK CASCADE, jeepney_id FK SET NULL, route_id FK SET NULL, token VARCHAR UNIQUE,
expires_at, revoked_at NULL, created_at`
Indexes: `user_id`, `token`, `expires_at`.
Opaque token only; links can be revoked early and are rejected after `expires_at`.

### driver_ratings
`id PK, driver_id FK CASCADE, student_id FK CASCADE, trip_id FK SET NULL,
rating ENUM(up,down), comment VARCHAR(280) NULL, created_at`
Indexes: `driver_id`, `student_id`.

### crowd_reports
`id PK, jeepney_id FK CASCADE, reporter_id FK CASCADE, level ENUM(low,medium,high), created_at`
Indexes: `jeepney_id`, `created_at` (only reports from the last 15 minutes are aggregated).

### fare_rules
`id PK, route_id FK CASCADE, base_fare DECIMAL(8,2), per_stop_fare DECIMAL(8,2) DEFAULT 0,
student_discount_pct INT DEFAULT 20, pwd_discount_pct INT DEFAULT 20,
senior_discount_pct INT DEFAULT 20, is_active, created_at, updated_at`
Index: `route_id`. Fare is computed in app code from stop sequence, never stored per trip.

### lost_found
`id PK, reporter_id FK CASCADE, route_id FK SET NULL, jeepney_id FK SET NULL,
description TEXT, status ENUM(open,claimed,closed), response TEXT NULL, created_at, updated_at`
Indexes: `status`, `reporter_id`.

### reminder_preferences
`id PK, user_id FK CASCADE UNIQUE, enabled, time_local VARCHAR(5) DEFAULT '07:00',
days_of_week VARCHAR(20) DEFAULT '1,2,3,4,5', last_sent_on VARCHAR(10) NULL, created_at, updated_at`
Index: `enabled`. The reminder job runs every minute and compares against Asia/Manila time.

## Operational notes

- Charset `utf8mb4`, collation `utf8mb4_unicode_ci`; InnoDB.
- Connection pool 10 by default (`mysql2`).
- `latest_locations` is hot and small; it is the only table read for map snapshots.
- `location_history` grows at roughly 360 rows/hour/driver at 10 s intervals; retention and
  composite indexes keep it manageable. With 20 drivers for 8 h/day that is ~576k rows/month.
- Duplicate/out-of-order GPS points are rejected in the service layer, not left to the DB.
- No PostGIS/Postgres features; all geospatial maths is Haversine in TypeScript.
