# UI redesign audit — reference-driven refresh

Branch: `ui-reference-redesign`
Date: 2026-11-25
Method: static audit of every screen/component plus live verification against the running
backend (`http://127.0.0.1:4000/api/v1`) and admin dev server (`http://localhost:5173`).
No image asset was supplied; the written reference description in the task is the source of truth.

## 1. Current state — admin (`admin/`)

### Screens and routes (HashRouter)

| Route | Screen | Group |
| --- | --- | --- |
| `/login` | `LoginPage` | Split marketing + sign-in |
| `/` | `DashboardPage` | Operations → Dashboard |
| `/live` | `LiveMapPage` | Operations → Live map |
| `/routes` | `RoutesPage` | Management → Routes |
| `/stops` | `StopsPage` | Management → Stops |
| `/jeepneys` | `JeepneysPage` | Management → Jeepneys |
| `/drivers` | `DriversPage` | Management → Drivers |
| `/users` | `UsersPage` | Management → Users |
| `/fare` | `FarePage` | Management → Fare rules |
| `/reports` | `ReportsPage` | Monitoring → Reports |
| `/announcements` | `AnnouncementsPage` | Monitoring → Announcements |
| `/lost-found` | `LostFoundPage` | Monitoring → Lost & found |
| `/sos` | `SosPage` | Monitoring → SOS alerts (live badge) |
| `/analytics` | `AnalyticsPage` | Monitoring → Analytics |
| `/settings` | `SettingsPage` | System → Settings |

All protected screens render through `components/Layout.tsx`.

### Existing components
`components/ui.tsx`: `Button`, `Card`, `Badge`, `Field`, `Input`, `Select`, `Textarea`, `Modal`,
`Spinner`, `EmptyState`, `ErrorNote`, `SuccessNote`.
`components/`: `Icon` (hand-built SVG set, no icon library), `LiveMap` (Leaflet + OSM),
`LocationPicker` (Leaflet + Nominatim), `QrCode` (canvas via `qrcode`), `Layout`.

### Styling problems found
- Only one authored stylesheet (`src/styles.css`, ~1546 lines), currently **dark-only**.
- `src/theme/tokens.ts` exists but is unused indirection — it only returns `var(--…)` strings.
- No light theme, no theme provider, no `prefers-color-scheme`, no toggle.
- Many hardcoded colors/spacing/radius/shadow literals bypass the few CSS variables.
- Three undefined CSS variables with dark fallbacks (`--surface`, `--surface-alt`, `--danger`)
  are leftovers from another design language.
- No chart library. Dashboard "chart" is CSS bar divs; Analytics uses CSS bars. No SVG charts,
  no radial/area charts, no skeleton loading component, no toast system.
- `window.confirm()` is used for destructive actions on several pages.
- Empty states are mostly ad-hoc `<p className="muted">…</p>`; only `SosPage` uses `EmptyState`.
- `DashboardPage` claims socket updates in its subtitle but has no socket subscription.

### Dashboard today
Data: `GET /admin/stats` + `GET /admin/live`, refreshed every 20 s.
Cards: 5 numeric stat tiles, live fleet map, 14-day CSS bar chart, "route coverage" mini rows,
active SOS list, quick-action links, server-time footer.
There is **no period filter, no right info panel, no radial/area charts, no search pill**.

### Auth / identity
`AuthContext` verifies `GET /auth/me`, stores tokens in `localStorage`, closes the socket on
logout. Logged-in admin name/initials appear only in the topbar; no avatar dropdown.

### Socket.IO
`getSocket()` singleton (WebSocket-only after the ECONNABORTED fix) consumed by `Layout`
(connect/disconnect/sos counters), `LiveMapPage` (location/status/offline/sos) and `SosPage`.
Events: `location:update`, `driver:status`, `jeepney:offline`, `sos:alert`, `sos:update`.

### Live verification (real data observed)
- `/admin/stats` → 8 users, 3 students, 4 drivers, 1 pending, 0 on duty, 3 jeepneys, 2 routes,
  10 trips in the seed history, 0 open reports/SOS.
- `/admin/analytics/demand` → 24 hourly waiting buckets (all zero), 2 routes with trips
  (R1: 9, R2: 1), crowd all zero, 1 open lost & found.
- `/admin/analytics/routes` → R1/R2 with `completedTrips`, `avgDurationMinutes`,
  `avgDistanceKm`, `lastTripAt`, `activeJeepneys`.
- `/admin/trips` → trips carry `driverName`, `routeName`, `routeCode`, `plateNo`, but **no
  origin/destination stop ids**.
- `/admin/live` → `{ jeepneys: [], sos: [], serverTime }` while nobody is on duty.
- `/ratings/drivers/:id` → `{ up, down, total, score }`, currently all zero; `score` is an
  up-vote percentage, not a 1–5 star average.
- `/sos/active` → empty array. `/waiting/counts` exists but is not on the admin API surface
  used by the dashboard.

## 2. Backend data reality (what cards can honestly show)

### Available now
- **Jeepneys**: total from `/admin/stats.jeepneys`; live statuses from `/admin/live.jeepneys[]`
  (`driverStatus: on_route | full | on_break | offline`, `seatAvailability`, `routeColor`).
- **Drivers on duty**: `/admin/stats.activeDrivers`, `/admin/drivers?approval=all`.
- **Trips**: `/admin/stats.tripsToday`, `/admin/stats.dailyTrips` (14 days), `/admin/trips`
  (paginated), `/admin/analytics/routes` (per route, 60 days),
  `/admin/analytics/demand.routes[].trips` (7 days).
- **Routes/stops**: `/routes` (with ordered stops), `/stops`, `/waiting/counts` (active counts
  per stop).
- **Waiting requests**: `/admin/analytics/demand.hours` (7-day hourly),
  `/admin/analytics/demand.routes[].waiting`, `/waiting/counts` (live per stop).
- **Crowd**: `/admin/analytics/demand.crowd` (`low|medium|high`, last 24 h).
- **SOS**: `/sos/active` (full DTOs), `/admin/live.sos`, `/admin/stats.activeSos`.
- **Reports**: `/admin/reports?status=` (enriched, newest first).
- **Ratings**: only `/ratings/drivers/:driverId` → `{ up, down, total, score }`.
- **Admin identity**: `GET /auth/me` → `{ user }` with `displayName`, `email`, `role`.
- **Socket events** (unchanged): `location:update`, `driver:status`, `jeepney:offline`,
  `route:duty`, `sos:alert`, `sos:update`, `report:new`, `driver:approved`, `driver:rejected`,
  `notification`, `message:new`, `message:status`, `chat:typing`.

### Not available (must show real empty states or use a documented read-only addition)
- Duty hours per status/route (only `dutyStartedAt` + current status; no status history).
- Trips by hour, trips stacked by weekday/route for arbitrary periods.
- Ranked top stops (no boardings table; trips only link to a route).
- Combined recent-activity timeline.
- Global rating average (only per-driver).
- Trip origin/destination stops (routes have origin/destination **strings**, not stop ids).

Decision: add **one** read-only admin endpoint `GET /admin/analytics/overview` that derives
all of the above from existing tables (no new table, no migration, no writes). See
`docs/DECISIONS.md` (D021) and `docs/UI_REDESIGN_PLAN.md`.

## 3. Current state — mobile (`mobile/`)

### Navigation
- `navigation/RootNavigator.tsx` — auth stack + role stacks + modals.
- `navigation/StudentTabs.tsx` — 5 tabs: **Home, Favorites, Chats, Alerts, Profile**. The reference
  expects Map, Routes/Stops, Messages, Favorites, Profile; Alerts is currently a tab but Routes
  and Stops are only reachable as pushed screens.
- `navigation/DriverTabs.tsx` — 4 tabs: **Duty, Trips, Chats, Profile**. No unread badge on Chats,
  no dedicated SOS surface in the tab bar.
- Screens: 9 student, 11 shared, 2 driver, 2 auth, plus custom headers/maps/cards.

### Existing design system
- `theme/theme.ts` already has real `lightPalette` and `darkPalette`, `radii`, `spacing`,
  `fontSizes` and a `Palette` interface. `theme/ThemeProvider.tsx` persists mode in AsyncStorage
  and follows the system scheme, defaulting to `system` (light on most devices). This is close to
  the target but the primary is teal (`#0d9488`) rather than the reference navy/blue, and several
  screens still hardcode colors and sizes inline.
- `theme/tokens.ts` is a narrow `mobileTokens` object (`minTouchTarget: 48`, status names) that is
  not the source of truth for colors.
- `components/ui.tsx` provides `AppText`, `Button`, `Card`, `Badge`, `EmptyState`, `ErrorBanner`,
  `Screen`, `ScrollScreen`, `Spinner`, `SectionHeader`, `Stepper`, `DetailRow`, `IconButton`,
  `Modal` built on React Native + Ionicons. `components/` also has `Header`, `JeepneyCard`,
  `MapView` (Leaflet inside WebView with a dark CSS filter option).
- `i18n/translations.ts` holds flat EN/FIL keys; most new text must be added there.

### Screen-level findings
- **Student Home** (864 lines) is a long ScrollView: greeting + announcement banner, map,
  nearest jeepney list, favorites and alerts. It is not a full-bleed live map with floating cards
  and a bottom sheet; the map is one card among many. It has loading, empty, error/offline and
  data-saver branches, but no onboarding or permission-rationale screens.
- **JeepneyCard** (116 lines) shows a 42px icon, plate, status badge, ETA/distance and seats —
  the ETA is not the dominant number the reference calls for.
- **Student Routes/Stops** live in `TripPlannerScreen`, `ArrivalBoardScreen`, `TrackScreen`; lists
  are `ScrollView` maps rather than virtualized `FlatList`s, so long stop lists re-render whole.
- **ConversationScreen** (462 lines) already has `FlatList`, optimistic send, delivery/read ticks,
  socket updates and a failed state — a good base for the reference chat bubbles and quick replies.
- **Driver DutyScreen** (619 lines) has duty start/stop, three status actions, GPS/queue cards,
  announcements and SOS via `Alert.alert`. Controls are normal `Button` sizes (not ≥48dp
  deliberately large), status is expressed mostly through `Badge` color, and there is no
  press-and-hold SOS countdown.
- **Driver TripsScreen** has history and daily summary, but the daily numbers are small inline text
  rather than large glanceable StatCards.
- Only `ConversationScreen` uses `FlatList`; no `React.memo` item components and no `getItemLayout`.
  Marker updates are not isolated from detail rendering.
- Offline handling uses `NetInfo` + `ErrorBanner` per screen; last-known data is retained in some
  screens but not consistently labelled as stale. `ArrivalBoardScreen` still polls every 15 s with
  no data-saver branch, unlike Home and Track (25 s → 60 s with data saver).
- `theme/tokens.ts` is dead code (no imports). `Palette.shadow`, `Palette.accent`,
  `fontSizes.lg` and `radii.xs` are declared but unused; no React Native shadow/elevation style
  exists anywhere. The map's dark CSS filter duplicates `darkPalette.mapFilter` instead of reading it.
- `i18n/translations.ts` has full EN/FIL parity (494 keys each, no missing keys), but several UI
  strings bypass it: QR scanner copy, `format.ts` relative-time/units, accessibility labels
  ("Back", "Notifications", "Decrease", "Increase"), login/register placeholders and the
  notification fallback counterpart label "Chat".
- The same inline route-chip pattern is duplicated in Home, TripPlanner, FareCalculator, Reminders,
  LostFound and Favorites; several use hardcoded white text on arbitrary route colors, risking
  contrast failure. A shared chip component with computed on-color is needed.
- Test coverage is limited to config helpers and formatters; no component, navigation, theme or
  map-bridge tests exist.

### What must change
- Align the palette with the reference navy/blue while keeping light default and dark variant.
- Reorder student tabs to Map / Routes / Messages / Favorites / Profile, with unread badges.
- Make Map the full-screen student canvas with floating search/help cards and a bottom-sheet
  jeep card dominated by ETA, seats and distance; pair status with text + icon.
- Convert long lists to virtualized `FlatList` with memoized rows; isolate marker state so pin
  updates do not re-render the whole screen.
- Enlarge driver controls to ≥48dp, make duty banner huge, add press-and-hold SOS with countdown
  and confirmation, and promote daily-summary numbers to cards.
- Add ≤3 skippable onboarding screens with pre-permission reasons (location, notifications).
- Move all new strings into EN/FIL dictionaries; label offline views with last-updated time.

## 4. What must change

1. Replace the dark-only literal stylesheet with semantic light-first tokens + a dark variant.
2. Introduce real token files (no `var()` indirection) in both apps.
3. Build the missing base components (skeleton, status pill, number badge, timeline item,
   progress bar, stat card/tile, table, toast, tooltip, confirm dialog, tabs, segmented control,
   toggle, chips, avatar) on top of the existing ones.
4. Admin shell: navy sidebar, 3-zone layout, top period tabs + search pill, right info panel,
   collapsible rail, consistent page header.
5. Dashboard: implement the mapping table with real data and lightweight SVG charts.
6. Restyle every other admin page to the same card/table/pill/modal system.
7. Mobile: unify both roles under the same palette, radius, shadows, typography and pills;
   bottom tab bar with active state and unread badges; full-screen student map with floating
   cards; glanceable driver duty screen with huge targets.
8. Add loading/empty/error/offline/permission states everywhere; i18n all new student/driver text.
9. Keep every endpoint name, socket event, DB column, env var and business rule unchanged,
   except the documented read-only overview endpoint.

## 5. Post-redesign delta

This audit records the **starting state**. The sections above intentionally remain unchanged as
the baseline; the implemented result is recorded in `docs/UI_REDESIGN_PLAN.md` (completion table)
and `docs/DESIGN_SYSTEM.md`. Key resolutions:

- Dark-only admin stylesheet → semantic light-first tokens with a complete dark variant;
  camelCase CSS-variable references corrected.
- Ad-hoc dashboard cards → real data from the single read-only overview endpoint; no revenue,
  money, fares, boardings, fake names or reference assets.
- Native confirms → shared accessible `ConfirmDialog`; socket events and API contracts unchanged.
- Student Home scroll view → full-screen map, floating controls, bottom jeep sheet with real ETA;
  tabs reordered; stop timeline added; three-sheet skippable intro precedes the location prompt.
- Driver duty/trips → large 48dp+ controls, three text/icon status buttons, explicit GPS and
  offline states, unread badges, hold-to-send SOS with countdown and accessible alternative,
  virtualized history with a prominent daily summary.
- Long mobile lists → `FlatList` with memoized rows; map layer memoized; reduce-motion respected.
- New strings mirrored in EN/FIL with `{{value}}` interpolation; accessibility labels localized.

Remaining verification limits are environmental: Expo Go cannot validate background GPS, push or
the QR camera, so those flows still need a development build/real device. The admin chunk-size
warning remains a build-size note, not a runtime error.
