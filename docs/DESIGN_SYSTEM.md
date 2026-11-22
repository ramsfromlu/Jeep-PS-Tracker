# Design system

## Admin
Tokens are defined in `admin/src/theme/tokens.ts` and backed by CSS variables in `admin/src/styles.css`.
Use the shared components in `admin/src/components/ui.tsx` for buttons, inputs, cards, modals, badges, and empty/error states.

## Mobile
Tokens are defined in `mobile/src/theme/tokens.ts` and the existing theme palette in `mobile/src/theme/theme.ts`.
Use the shared components in `mobile/src/components/ui.tsx`.

## Status colors
- On Route: green
- Full: red/orange
- On Break: amber
- Offline: gray

Always pair status color with a text label or icon.
