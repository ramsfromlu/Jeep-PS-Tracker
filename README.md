<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/logo-full-white.svg" />
    <img src="docs/assets/brand/logo-full.svg" alt="Jeep PS Tracker" width="180" />
  </picture>
</p>

# Jeep PS Tracker

Real-time jeepney tracking for student commuters in the Philippines. Drivers broadcast live GPS
locations, students see jeeps on a map with ETA and chat with drivers, and admins manage the fleet
from a web dashboard. There is no fixed timetable: a jeep appears only while its driver is on duty.

## Monorepo layout

- `backend/` - Node.js + TypeScript + Express + Socket.IO + Drizzle ORM + MySQL 8
- `admin/` - React + Vite + TypeScript admin dashboard
- `mobile/` - Expo (React Native) student and driver app
- `docs/` - architecture, database, API, decisions, progress

## Prerequisites

- Node.js 20+ and npm 10+
- MySQL 8 (Docker, XAMPP, Laragon, or a portable server)
- For the mobile app: Android Studio or a physical Android device with a development build
  (Expo Go is not enough for background GPS)

## 1. Install dependencies

```bash
npm install
```

## 2. Configure environment

```bash
cp .env.example backend/.env
```

Edit `backend/.env` and set real `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values
(at least 32 characters each). The default `DATABASE_URL` points at
`mysql://jeep:jeep_dev_password@127.0.0.1:3306/jeep_ps_tracker`.

## 3. Start MySQL 8

### Option A: Docker Compose

```bash
docker compose up -d mysql
```

### Option B: XAMPP / Laragon / local MySQL

1. Start your MySQL 8 service.
2. Create the database and user:

```sql
CREATE DATABASE jeep_ps_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'jeep'@'%' IDENTIFIED BY 'jeep_dev_password';
GRANT ALL PRIVILEGES ON jeep_ps_tracker.* TO 'jeep'@'%';
FLUSH PRIVILEGES;
```

3. If MySQL runs on a non-default port, update `DATABASE_URL` in `backend/.env`
   (for example `...@127.0.0.1:3307/jeep_ps_tracker`).

## 4. Migrate and seed

```bash
npm run db:migrate --workspace backend
npm run db:seed --workspace backend
```

Seed accounts (passwords shown for local development only):

- Admin: `admin@jeep.ph` / `Admin123!`
- Student: `maria@student.ph` / `Student123!`
- Student: `jose@student.ph` / `Student123!`
- Driver (approved): `mario.driver@jeep.ph` / `Driver123!`
- Driver (approved): `lito.driver@jeep.ph` / `Driver123!`
- Driver (pending approval): `nico.driver@jeep.ph` / `Driver123!`

## 5. Run the backend

```bash
npm run dev --workspace backend
```

API: `http://localhost:4000/api/v1`  
Health: `http://localhost:4000/health`

## 6. Run the admin dashboard

```bash
npm run dev --workspace admin
```

Open `http://localhost:5173`.

## 7. Run the mobile app

```bash
npm run android --workspace mobile
# or
npm run ios --workspace mobile
```

Then start Metro with a development client:

```bash
npm run start --workspace mobile
```

Background GPS requires a development build, not Expo Go. Set `EAS_PROJECT_ID` in
`mobile/src/config.ts` (or the env override) to enable Expo push notifications.

## Tests

```bash
npm run test --workspace backend
npm run test --workspace admin
npm run test --workspace mobile
```

Type checking and linting:

```bash
npm run typecheck --workspace backend
npm run typecheck --workspace admin
npm run typecheck --workspace mobile
npm run lint --workspace backend
npm run lint --workspace admin
npm run lint --workspace mobile
```

## Key engineering notes

- Maps use Leaflet with OpenStreetMap tiles (no API keys required).
- Distance, ETA and geofence checks use the Haversine formula in application code.
- `latest_locations` is a hot one-row-per-jeep table; `location_history` is append-only
  with composite indexes and a retention job.
- Refresh tokens are opaque and hashed at rest; access tokens expire after 15 minutes.
- No Redis dependency; chat rate limiting uses an indexed MySQL count.
- Duty-based availability only: there is no fixed timetable or fixed number of jeeps.

## Deployment

See `docs/DEPLOYMENT.md` (create from the template below) for free-tier-friendly hosting
notes. MySQL 8 is required; use any MySQL-compatible host.
