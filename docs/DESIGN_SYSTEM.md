# Design system

The redesign uses **one visual language across all three apps**, implemented with local tokens and
small components only. No reference brand assets, names, numbers, icons or copied text are used.
Every card, tile, chart and list is backed by real API data; when data is missing the UI shows a
labelled empty state instead of a decorative number.

## Source of truth

| App | Tokens | Theme provider | Shared components | Charts |
| --- | --- | --- | --- | --- |
| Admin | `admin/src/theme/tokens.ts` | `admin/src/theme/ThemeProvider.tsx` (injects kebab-case CSS variables) | `admin/src/components/ui.tsx` | `admin/src/components/charts.tsx` |
| Mobile | `mobile/src/theme/tokens.ts`, re-exported by `mobile/src/theme/theme.ts` | `mobile/src/theme/ThemeProvider.tsx` | `mobile/src/components/ui.tsx`, `mobile/src/components/Header.tsx` | none needed |

Do not write raw hex, `rgba(...)` or one-off pixel sizes inside screens. Read from the token files.
The admin CSS variables are **kebab-case** (`--surface-alt`, `--radius-md`); camelCase references
silently fall back to defaults.

## Palette

Light is the default in both apps; dark is a complete variant. Both palettes keep on-color text
readable (`primaryText`, `dangerText`, `successText`, `sidebarTextStrong`, plus `contrastText()`
for arbitrary API route colors).

| Token | Light intent | Notes |
| --- | --- | --- |
| `canvas` / `bg` | `#F4F7FB` | Main workspace/background behind cards |
| `surface` / `bgElevated` | `#FFFFFF` | Cards, topbar, bottom tab bar |
| `surfaceAlt` / `surfaceMuted` | `#EEF3FA` / `#E7EDF6` | Insets, inactive controls, dividers |
| `primary` | `#2563EB` | Actions, active pills, links, focus |
| `sidebarFrom` → `sidebarTo` | `#243B7A` → `#1E3A6E` | Admin full-height rounded navy sidebar |
| `sidebarActive` | `#162C5C` | Darker active nav pill |
| `text` / `textMuted` / `textFaint` | `#17233B` / `#5B6B84` / `#7D8CA3` | Body / secondary / tertiary |
| `success`, `warning`, `danger`, `info`, `orange`, `slate` | see token files | Status tones; always paired with text/icon |

Dark variants use `#0B1324` canvas and `#111C31` surfaces with brighter accents. The map's dark
filter comes from `mapFilter`; motion settings come from the OS.

## Shape, depth and type

- **Admin radii:** `--radius-sm: 10px`, `--radius-md: 16px`, `--radius-lg: 20px`, `--radius-pill: 999px`.
  Cards use 16px radius and `--shadow-sm`; floating panels use `--shadow-md` / `--shadow-lg`.
- **Mobile radii:** `xs: 6`, `sm: 10`, `md: 16`, `lg: 20`, `xl: 28`, `pill: 999`. Cards use `lg`
  with `cardShadow(colors.shadow)`, chips and badges use `pill`.
- **Mobile spacing:** `xxs: 2`, `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 22`, `xxl: 32`.
- **Mobile type:** `xs: 12`, `sm: 14`, `md: 16`, `lg: 18`, `xl: 22`, `xxl: 28`, `display: 36`.
- **Touch targets:** `mobileTokens.minTouchTarget = 48`. Buttons, icon buttons, status controls,
  steppers and tab bars use it; driver controls are deliberately larger.
- **Focus:** admin `--focusRing` is a 3px translucent primary ring; mobile controls expose
  `accessibilityRole`, labels and states and keep a visible pressed background.

## Status semantics (fixed in both apps)

| Status | Color tone | Text / icon |
| --- | --- | --- |
| On Route / Completed / Resolved | green | `radio`, `checkmark-circle`, label |
| Full / Open | red | `people`, `alert`, label |
| On Break | amber | `cafe`, label |
| Offline / default | slate | `power-outline`, `cloud-offline-outline`, label |
| In Progress / Active / Reviewing | orange | `time`, `refresh`, label |

`admin` renders these via `StatusPill`; mobile via `StatusPill`, `Badge` and `statusTone(statusKey(...))`.
Color is never the only signal.

## Admin layout and components

- **Three zones:** navy rounded sidebar (248px), light main card grid, fixed right info panel.
  Sidebar groups: Operations, Management, Monitoring, System; active item is a darker pill; SOS
  badge and pinned Logout live in the sidebar. Topbar carries breadcrumb, search pill and
  `ThemeToggle`.
- **Responsive:** ≥1280px full three zones; 1100–1279px right panel drops below the grid;
  900–1099px sidebar becomes a 76px icon rail; <900px drawer with scrim, Esc close and focus trap.
- **PageHeader** gives every page a title, description and primary action. Period tabs
  (Today/Week/Month/Year) use a blue underline and re-query the real overview endpoint.
- **Reusable UI:** `Button`, `Card`, `Badge`, `StatusPill`, `Field`, `Input`, `Select`, `Textarea`,
  `Modal`, `ConfirmDialog`/`useConfirm`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorNote`,
  `OfflineNote`, `PermissionNote`, `SuccessNote`, `PageHeader`, `StatCard`, `Tabs`, `SearchPill`,
  `ProgressBar`, `TimelineItem`.
- **Charts:** `ArcGauge` (duty arcs), `StackedBars` (trips by day/route) and `Sparkline`
  (hourly trips). Hand-written SVG/CSS, theme variables only, `aria-label` plus text summary.
  See `docs/DECISIONS.md` D022.

## Mobile components and role patterns

Shared UI: `AppText`, `Button`, `IconButton` (48dp), `Screen`, `ScrollScreen`, `Card`, `Input`,
`Badge`, `Avatar`, `Spinner`, `ErrorBanner`, `EmptyState`, `SectionHeader`, `Divider`, `Segmented`,
`Stepper`, `ModalSheet`, `DetailRow`, `OptionList`, `StatusPill`, `StatTile`, `Skeleton`, `RouteChip`.
Supporting pieces: `ScreenHeader`/`BellButton`/`RoutePill`, memoized `JeepneyCard`, memoized
`MapView` (Leaflet WebView), `MapIntro`, `RouteStopTimeline`, `useUnreadConversations` and
`useReducedMotion`.

- **Student:** tabs are Map / Routes / Messages / Favorites / Profile, with an unread badge on
  Messages and an Alerts route in the root stack. Map is a full-screen Leaflet canvas with floating
  pill search, route chips, locate/refresh/notifications controls, announcement/offline/error
  cards and a bottom sheet of real jeepneys with a large ETA detail sheet. Routes reuses
  `TripPlannerScreen` with a real, numbered stop-order timeline; no arrival times are invented.
  Up to three skippable intro sheets explain the map, stop order and optional location permission
  before any prompt. Data saver keeps the map hidden and slows polling from 25 s to 60 s.
- **Driver:** high-contrast, glanceable duty screen with a large vehicle/status card, three ≥48dp
  status buttons with text, icon and selected checkmark, offline/on-duty control, seats stepper,
  GPS/queue/connection card with explicit permission states, unread message shortcut, and a
  press-and-hold SOS control with a visible countdown plus a confirmation-based alternative.
  Trips shows a daily summary followed by a virtualized, memoized trip history. Animation is
  intentionally minimal; `useReducedMotion` disables sheet and map tweening.

## Interaction states

Every screen provides: **loading** (skeleton or spinner, never an infinite blank), **empty**
(icon + explanation + action where useful), **error with Retry**, **offline with last-known data**
(banner plus last-updated time where available), **no-permission** (reason and retry control) and
**success** (the real data view). Mobile copy is in flat EN/FIL dictionaries. Admin dialogs trap
focus, close on Esc and put Cancel left / main action right.

## Performance rules

- Long lists use `FlatList` with `removeClippedSubviews`, `initialNumToRender`, `windowSize` and
  memoized row components (`JeepneyCard`, `ConversationRow`, `TripRow`, `DailySummary`,
  `RouteStopTimeline`).
- `MapView` is memoized and receives stable `route`, `style` and `onMarkerPress` props; marker
  patches update the existing WebView instead of remounting it or re-rendering detail cards.
- Heavy screens stay lazy via React Navigation; no new heavy dependencies were introduced.

## Verification checklist

Root `npm run typecheck`, `npm run lint`, `npm run test` (68 tests) and
`npm run build --workspace admin`; walk flows in light/dark, EN/FIL, 360×640, large phone,
tablet and 1280px laptop, with larger system font; check keyboard focus, dialogs, offline and
error states; confirm no console errors and no hardcoded colors/sizes in screens.
