# UI redesign plan — reference-driven refresh

Branch: `ui-reference-redesign`
Companion docs: `docs/UI_REDESIGN_AUDIT.md` (current state), `docs/DESIGN_SYSTEM.md` (final system),
`docs/DECISIONS.md` D021 (the one read-only data addition).

## Guiding constraints

- No business-logic changes: no endpoint renames, no socket-event changes, no DB-column changes,
  no env-var changes, no auth changes.
- No revenue, money or fare figures on any dashboard card. The system does not collect fares.
- No reference brand assets, icons, names, text or numbers. Jeep PS Tracker branding only.
- Light theme is the default; dark is a polished variant. Both WCAG AA.
- Charts: small hand-written SVG/CSS components. No new dependency (documented in D022).

## Card-to-data mapping (admin dashboard)

| Card | Data source | Real fields used | Empty behaviour |
| --- | --- | --- | --- |
| Duty hours arcs | `GET /admin/analytics/overview` | `duty.byRoute[].hours`, `duty.totalHours`, `duty.byStatus` | "No duty time recorded for this period" |
| Jeepneys big number + tiles + faint map | `GET /admin/stats`, `GET /admin/live`, `GET /routes` | `jeepneys`, live `driverStatus` counts, route colors, coordinates | "No jeepneys sharing location" (tiles still show fleet totals) |
| Trips by day stacked bars | `GET /admin/analytics/overview` | `trips.byDay[].byRoute[].count`, routes from `/routes`, aggregated to weekday (week) or month (year) | "No trips for this period" |
| Trips today + hour sparkline + route progress | `GET /admin/analytics/overview` | `trips.total`, `trips.byHour`, `trips.byRoute` | "No trips for this period" |
| Recent activity timeline | `GET /admin/analytics/overview` | `activity[]` (trip / SOS / report) with status | "No recent activity" |
| Ratings summary (right panel) | `GET /admin/analytics/overview` | `ratings.up/down/total/score` | "No ratings yet" |
| Top stops (right panel) | `GET /admin/analytics/overview` | `topStops[].stopName/waiting/trips` | "No stop activity yet" |
| Incidents (right panel) | `GET /sos/active`, `GET /admin/reports`, `GET /lost-found` | SOS `driverName`/`plateNo`, report `category`, lost-found `status` | "All clear — no open incidents" |
| Period tabs | `GET /admin/analytics/overview?period=` | all cards re-query on change | n/a |
| User block | `GET /auth/me` (already in `AuthContext`) | `displayName`, `email` | n/a |

Live updates: `location:update`, `driver:status`, `jeepney:offline`, `sos:alert`, `sos:update`
patch the jeepney tiles, map background and incident panel without a reload.

## Backend change (one read-only endpoint)

`GET /api/v1/admin/analytics/overview?period=today|week|month|year`
→ `{ data: { period, range, duty, trips, topStops, ratings, activity } }`.

Files: `admin.schemas.ts`, `admin.repository.ts`, `admin.service.ts`, `admin.controller.ts`,
`admin.routes.ts`. Already-mounted admin router supplies auth + admin role. No migration, no writes,
no new dependency. Documented as D021.

## Phase 1 — design tokens and base components

- **Admin**: replace `src/theme/tokens.ts` with real values; add `src/theme/ThemeProvider.tsx`
  (manual + system, persisted); rewrite `src/styles.css` around semantic CSS variables for
  light/dark; extend `src/components/ui.tsx` with the full base set; add `src/components/charts.tsx`.
- **Mobile**: replace `src/theme/tokens.ts` with real light/dark token objects; extend
  `src/theme/theme.ts`/`ThemeProvider` for light default + dark variant; extend `src/components/ui.tsx`;
  add status pills, tiles, skeletons where missing.
- Status semantics fixed everywhere: On Route green, Full red/coral, On Break amber, Offline gray,
  In Progress orange, Completed green — always paired with text/icon.
- Verify: `npm run typecheck`, `npm run lint`, `npm run test`, admin build.

## Phase 2 — admin shell

- 3-zone layout: navy rounded sidebar (grouped nav, active pill, SOS badge, pinned Logout,
  collapsible rail), light main area with page header + period tabs + search pill, white right
  panel on Dashboard.
- Responsive: ≥1280 full 3 zones; 1100–1279 right panel below the grid; 900–1099 icon rail;
  <900 drawer. Consistent `PageHeader` on every page (title, description, primary action).
- Verify in browser at 1280px, tablet width, and with the sidebar collapsed.

## Phase 3 — admin dashboard and pages

- Implement every card above with skeleton / empty / error+Retry / live states.
- SVG charts: concentric semicircle arcs, stacked weekday bars, gradient area sparkline,
  thin progress bars.
- Restyle Live map (full-width rounded card, floating legend, route/status filters, details panel),
  Routes, Stops, Jeepneys, Drivers, Users, Fare, Reports, Announcements, Lost & found, SOS,
  Analytics, Settings and Login. Tables get soft row separation, status pills, grouped actions,
  search/filter/pagination. Modals: Cancel left, main action right, focus trap, Esc close.
  Replace `window.confirm()` with `ConfirmDialog`.
- Verify each page in browser, check console, light/dark, keyboard focus.

## Phase 4 — student app

- Bottom tab bar (Map, Routes/Stops, Messages, Favorites, Profile) with active state + unread badges.
- Home = full-screen Leaflet WebView map with floating search pill, center-on-me, legend, and a
  bottom-sheet jeep card: plate, StatusPill, big ETA number, distance, last updated, tiles for
  ETA/distance/seats, prominent Message driver.
- Routes/stops: searchable numbered list, recent/favorites first, TimelineItem stop order.
- Chat: bubbles, ticks, quick-reply chips, header with driver name/status.
- Friendly EN/FIL empty/error/offline/permission states via i18n; ≤3 skippable onboarding screens
  with permission rationale before each prompt.

## Phase 5 — driver app

- Shared tokens with larger type and higher contrast; 48dp minimum touch targets.
- Duty screen: huge Start/End Duty control, green ON DUTY / gray OFFLINE banner, three large
  status buttons (On Route, Full, On Break) with active highlight, compact route card,
  GPS/connection card, unread messages card, no heavy animation.
- Messages inbox with unread badges and one-tap quick replies; press-and-hold 2 s SOS with
  countdown and confirmation; trips/daily summary in a secondary tab using StatCards.

## Cross-cutting verification

- `npm run typecheck && npm run lint && npm run test` at root; `npm run build --workspace admin`.
- Walk each role's flow live: login → main task → empty → error (backend off) → offline.
- 360×640 phone, large phone, 1280 laptop, tablet width, larger system font.
- No console errors/warnings; no regression in existing features; fresh clone instructions intact.
- Final `docs/DESIGN_SYSTEM.md` with tokens, components, chart components and this mapping.

## Completion record (branch `ui-reference-redesign`)

| Phase | Commit | Result |
| --- | --- | --- |
| Step 0 — audit/plan | `93c0f97` | Audits and card-to-data mapping written |
| Phase 1 — tokens/components | `7e60895` | Admin + mobile tokens, light/dark, base UI, SVG charts |
| Phase 2 — admin shell | `43ee900` | Navy sidebar, three zones, responsive rail/drawer, PageHeader |
| Phase 3 — dashboard | `2894924` | Real overview data, period tabs, charts, states, confirm dialog |
| Phase 4 — student | `317a30d` | Map-first tabs, full-screen map, bottom sheet, stop timeline, intro, chat polish |
| Phase 5 — driver | `e605e11` | Large duty/status controls, hold SOS, unread badges, virtualized trips |

Implementation notes against the original plan:

- The SOS hold is **3 s**, not 2 s, so a visible countdown is readable at a glance; the
  confirmation alternative is retained as an accessible path (D025).
- Student "Routes/Stops" is a single Routes tab reusing `TripPlannerScreen` plus a real stop-order
  timeline; Alerts stays in the root stack and is linked from Profile (D024).
- Only the documented read-only overview endpoint was added to the backend; no other contract,
  schema, env var, auth rule or socket event changed (D021).

Final verification: root typecheck/lint/test pass (backend 49, admin 9, mobile 10 = 68 tests),
admin production build passes, no `console.log`/`any`/TODO stubs in UI code, no hardcoded screen
colors. Browser walkthroughs covered admin Today/Week/Month/Year, light/dark, 1280px, rail and
drawer widths, keyboard focus and dialog Esc/focus trap with no console errors. Mobile changes
were checked by typecheck/lint/tests and static flow review; native background GPS, push and QR
camera still require a development build/real device (documented blocker).
