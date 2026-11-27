# Project progress

Last updated: 2026-11-27

This file records what is finished, what is in motion, and what is blocked. It is updated at the end of
each phase so the repository can be resumed from a clean checkout.

## Phase status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Product plan, architecture, ERD, API contract, risks, decisions | Complete |
| 1 | Repository scaffold, workspace scripts, environment templates, Docker Compose (authored) | Complete |
| 2 | Backend: schema, migrations, auth, geo/ETA, locations, routes/stops/fleet, drivers, chat, alerts, reports, SOS, admin | Complete |
| 3 | Admin dashboard (React + Vite + Leaflet): login, live map, CRUD, approvals, reports, SOS, analytics, settings | Complete |
| 4 | Mobile foundation: Expo config, theme/dark mode, i18n, API client, auth + refresh, navigation, push deep links | Complete |
| 5 | Student experience: live map, nearest jeepney, favorites, alerts, subscriptions, chat, reports, notifications | Complete |
| 6 | Driver experience: duty toggle, seats, background GPS task, offline queue, chat, SOS, trips | Complete |
| 7 | Push notifications (Expo) and in-app notification mirror | Complete (backend + mobile client) |
| 8 | Hardening, tests, retention jobs verification | Complete |
| 9 | Deployment guide, fresh-clone verification, final documentation | Complete |
| 10 | Tier 1–3 feature expansion (waiting, arrivals, announcements, share, QR, ratings, crowd, planner, fares, data saver, reminders, driver summary, demand analytics, lost & found) | Complete |
| 11 | Jeep PS Tracker branding: official logo, generated assets, admin/mobile/docs integration | Complete |
| 12 | Exhaustive verification inventory (admin, backend, mobile, sockets, rules, disconnected pieces) | Complete (inventory only) |
| 13 | Backend REST API, auth, and permissions verification | In progress (65 Supertest integration tests pass) |

## Branding (phase 11)

- Source audit: all three official SVGs exist, vector, 2048 viewBox, transparent background, single black fill; `logo-icon-white.svg` is misnamed and the white variants are derived by single-colour fill replacement.
- Asset pipeline: `scripts/generate-brand-assets.mjs` with `sharp` devDependency; `npm run brand:generate` regenerates Admin, mobile and docs assets.
- Admin: reusable `<Logo />`, clickable sidebar brand, login logo, favicon.ico/svg, apple-touch, PWA icons, maskable icon, manifest, theme color, title.
- Mobile: Expo SDK 58 app icon, adaptive icon, splash, notification icon, web favicon, reusable `Logo` on auth/onboarding/headers/settings.
- Docs: README logo, `docs/BRANDING.md`, decisions recorded.

## What works today

### Backend (`backend/`)

- Drizzle ORM schema with 28 tables; migrations `0000`–`0007` applied to the local MySQL 8 database.
- Seed script with two routes, six stops, three jeepneys, three drivers (one pending), two students and an admin.
- JWT access tokens (15 min) plus rotating opaque refresh tokens hashed at rest.
- Duty-based driver availability with stale-duty sweep; no fixed timetable anywhere.
- Location ingest (single + batch), live snapshot, nearest search, history, retention cleanup.
- Route/stop/jeepney CRUD with stop ordering and soft delete.
- Stop-proximity alerts with server-side evaluation and cooldown, favorites, route subscriptions.
- Conversations and messages with sent/delivered/read receipts, typing indicators and push fan-out.
- Reports, SOS, admin stats/live/users/trips/analytics, notification mirror.
- Tier 1–3 endpoints: waiting requests, announcements, share links, driver ratings, crowd reports,
  fare rules/calculator, reminders, lost & found, driver daily summary and demand analytics.
- User-generated submissions are rate limited per authenticated user (20 per 10 min by default,
  configurable with `USER_CONTENT_RATE_LIMIT_PER_10_MIN`); chat uses a MySQL-backed limiter.
- Retention job prunes expired tokens, old notifications, waiting requests, share links, archived
  announcements, crowd reports, ratings, closed lost & found and location history.
- Socket.IO authentication and events for locations, driver status, chat, SOS and reports.
- Unit tests: 45 passing with `node --test` through `tsx`.
- `npm run typecheck --workspace backend` and `npm run lint --workspace backend` pass.

### Admin (`admin/`)

- React 18 + Vite 6 + TypeScript, React Router (hash router), Leaflet with OpenStreetMap tiles.
- Sign-in restricted to admin accounts, automatic access-token refresh, shared auth context.
- Dashboard with live fleet, KPI cards, 14-day trips chart, SOS banner and quick actions.
- Live map with route filter, socket updates plus polling fallback, selected-jeepney details and SOS pins.
- Routes page with create/edit/disable and drag-free stop ordering.
- Stops page with map picking, search and detail panel.
- Jeepney fleet CRUD, driver assignment and printable/scannable `jeep:<uuid>` QR codes.
- Driver approvals, rejection, force-offline and jeepney reassignment.
- Users directory, report triage with admin notes, SOS console, route analytics and recent trips.
- New pages: fare rule CRUD, announcements management, lost & found triage, and demand analytics
  (hourly waiting bars, crowd distribution, per-route demand table).
- Settings: profile update, API health check and Expo push test.
- Unit tests: 9 passing (`node --test`), lint and typecheck clean, production build succeeds.

### Mobile (`mobile/`)

- Expo SDK 58 / React Native 0.88 TypeScript app with React Navigation (bottom tabs + native stacks), not Expo Router.
- Student tabs: Home live map, Favorites, Chats, Alerts, Profile. Driver tabs: Duty, Trips, Chats, Profile.
- Leaflet-in-WebView map with smooth animated markers, route polyline, stop and jeepney pins, fit-to-bounds.
- Background GPS via `expo-location` TaskManager with foreground-service fallback and AsyncStorage queue; batch upload + retry.
- Real-time socket subscriptions for locations, driver status, chat, SOS and notifications; REST chat with optimistic messages and receipts.
- Push registration/deep links through Expo Notifications with in-app notification inbox.
- Dark mode, English/Filipino i18n, favorites, stop alerts, route subscriptions, report/feedback, SOS.
- New screens: arrival board, share trip, QR scan/jeep info, trip planner, fare calculator, lost & found,
  daily reminders and announcements. Driver ratings, crowd reports and share links are reachable from
  the tracking screen; data saver hides the map on Home/Track and slows polling.
- Unit tests: 7 passing (`node --test` through `tsx`); typecheck and lint clean.

### Local environment notes

- MySQL 8.4.9 runs on port **3307** from a portable extract in `.tools/` (gitignored) because Docker is not
  installed on this machine. The committed `docker-compose.yml` remains the documented path.
- Rollup's native Windows binary is blocked by an Application Control policy. The root `overrides` map
  `rollup` to `@rollup/wasm-node` so Vite dev/build and Vitest work without the native addon.
- Backend dev server: `npm run dev --workspace backend` (port 4000).
- Admin dev server: `npm run dev --workspace admin` (port 5173).
- Metro dev server: `npm run dev --workspace mobile` (port 8081).

## Next up

1. Execute every row in `docs/CHECK_MATRIX.md` (UI, API, DB, permissions, real-time).
2. Fix and regress-test all Critical/High/Medium findings.
3. Complete `docs/FULL_CHECK_REPORT.md` and the real-device checklist.

## Known limitations

- Expo push notifications, background GPS and QR camera scanning need a development build; Expo Go cannot run them.
- Waiting-request distance verification is deliberately soft: no student location is stored solely for that check.
- The admin dashboard cannot be built with the native Rollup addon on this machine; the WASM override is used.
- Docker Compose has been authored but not executed locally (no Docker engine available).
