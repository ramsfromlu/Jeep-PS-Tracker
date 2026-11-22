# UI redesign plan

## Branch
`ui-redesign`

## Phase 1: Design system
1. Add design tokens for admin and mobile.
2. Standardize status colors and labels.
3. Replace ad-hoc button, input, card, modal, badge, and empty/error states with shared components.
4. Document tokens and usage in `docs/DESIGN_SYSTEM.md`.

## Phase 2: Student app
1. Make Home a full-screen map with a draggable bottom sheet for the nearest jeep.
2. Improve route/stop selection, ETA prominence, and status pills.
3. Strengthen loading, empty, error, offline, and permission states.
4. Polish chat, favorites, alerts, notifications, and settings.

## Phase 3: Driver app
1. Make duty state the most visible element.
2. Enlarge status controls and touch targets.
3. Make GPS/connection status glanceable.
4. Protect SOS with press-and-hold.
5. Keep chat quick replies above the keyboard.

## Phase 4: Admin dashboard
1. Improve sidebar grouping, active state, and SOS badge.
2. Add dashboard attention list and compact live map.
3. Standardize tables, filters, pagination, and empty states.
4. Improve forms, modals, validation, and destructive confirmations.
5. Improve live map legend, stale markers, and jeep details panel.

## Verification
Run lint, type-check, and tests after each phase. Check light/dark mode, small and large screens, and offline/error states.
