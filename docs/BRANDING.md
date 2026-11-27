# Jeep PS Tracker branding

Single source of truth for the Jeep PS Tracker name, logo, colours and generated brand assets.

## Source audit

| File | Role | Type | Notes |
| --- | --- | --- | --- |
| `assets/logo-source/logo-full.svg` | Primary lockup: grille mark + “JEEP PS TRACKER” wordmark | Vector, 2048 × 2048 viewBox | Transparent background, single `#000000` fill. Artwork is centred with built-in clear space. |
| `assets/logo-source/logo-icon.svg` | Square grille mark | Vector, 2048 × 2048 viewBox | Transparent background, single `#000000` fill. Safe for icons and collapsed navigation. |
| `assets/logo-source/logo-icon-white.svg` | Claimed white icon | Vector, 2048 × 2048 viewBox | **Misnamed.** It contains the full lockup and still declares `fill="#000000"`. Not used as a white source. The white variants are derived from the two authoritative files above by replacing the single fill colour only. |

The supplied artwork is used as-is. It is never redrawn, recoloured (other than the documented
single-colour white derivative), stretched, cropped, feathered or filtered. All output keeps the
source aspect ratio and the artwork's own clear space.

## Brand colours

| Token | Value | Use |
| --- | --- | --- |
| Brand navy | `#1E3A6E` | PWA/app icon background, splash background, adaptive-icon background, favicons |
| Brand navy light | `#243B7A` | Admin sidebar gradient start |
| Brand ink | `#000000` | Supplied logo fill on light surfaces |
| Brand white | `#FFFFFF` | Derived logo fill on navy/dark surfaces |
| UI primary blue | `#2563EB` | Existing product primary; notification accent |
| Light canvas | `#F4F7FB` | Light surfaces |
| Light card | `#FFFFFF` | Light elevated surfaces |
| Dark canvas | `#0B1324` | Dark surfaces |
| Dark card | `#111C31` | Dark elevated surfaces |
| On-brand text | `#FFFFFF` | Text over navy |

The logo itself is monochrome. Product UI colours come from the existing design tokens in
`admin/src/theme/tokens.ts` and `mobile/src/theme/tokens.ts`; no new hardcoded UI colours are
introduced by this branding work.

## Generated assets

Run the documented pipeline from the repository root:

```bash
npm run brand:generate
```

`scripts/generate-brand-assets.mjs` uses `sharp` (root devDependency) to read the two authoritative
SVGs and produce every derivative. Operations are limited to:

1. Copying the source SVG.
2. Replacing the source `fill="#000000"` with `fill="#FFFFFF"` for white variants.
3. Rasterising at the target size with the source aspect ratio preserved.
4. Adding the documented solid navy container / transparent padding required by each platform.
5. Packing 16/32/48 PNG frames into a standard ICO container without another dependency.

### Shared / documentation

| Asset | Size | Purpose |
| --- | --- | --- |
| `docs/assets/brand/logo-full.svg` | vector | README/docs light mode |
| `docs/assets/brand/logo-full-white.svg` | vector | README/docs dark mode |
| `docs/assets/brand/logo-icon.svg` | vector | Compact docs mark |

### Admin (`admin/public`)

| Asset | Size | Purpose |
| --- | --- | --- |
| `brand/logo-full.svg` | vector | Full lockup, light surfaces |
| `brand/logo-full-white.svg` | vector | Full lockup, navy/dark surfaces |
| `brand/logo-icon.svg` | vector | Icon, light surfaces |
| `brand/logo-icon-white.svg` | vector | Icon, navy/dark surfaces |
| `favicon.svg` | vector | Navy rounded tile + white mark, theme independent |
| `favicon.ico` | 16 + 32 + 48 | Browser tab / legacy |
| `apple-touch-icon.png` | 180 × 180 | iOS home screen |
| `pwa-192.png` | 192 × 192 | PWA `any` |
| `pwa-512.png` | 512 × 512 | PWA `any` |
| `maskable-512.png` | 512 × 512 | PWA `maskable`, 60% safe-zone artwork |
| `site.webmanifest` | JSON | Name, colours and icon set |

`brand/logo-*.svg` are the only UI logo files; the Admin uses one reusable `<Logo />` component with
`full` / `icon` variants and light / dark tones. The sidebar keeps the white mark on navy, switches
to the icon-only lockup when the rail collapses, and both states link to the dashboard.

### Mobile (`mobile/assets`)

| Asset | Size | Purpose |
| --- | --- | --- |
| `icon.png` | 1024 × 1024 | iOS / store icon, navy background |
| `adaptive-icon.png` | 1024 × 1024 | Android adaptive foreground, transparent, safe-zone scaled |
| `splash-icon.png` | 1024 × 1024 | Expo splash logo, transparent white lockup |
| `notification-icon.png` | 96 × 96 | Android notification silhouette, white on transparent |
| `favicon.png` | 48 × 48 | Expo web favicon |
| `brand/logo-full-black.png` | 1024 × 1024 | In-app full lockup, light theme |
| `brand/logo-full-white.png` | 1024 × 1024 | In-app full lockup, dark theme |
| `brand/logo-icon-black.png` | 512 × 512 | In-app icon, light theme |
| `brand/logo-icon-white.png` | 512 × 512 | In-app icon, dark theme |

`mobile/app.json` points at these files. Native projects are generated from app config and are not
committed, so a new development/release build is required before the launcher, splash and
notification icons change on a device.

## Status

| Area | Status |
| --- | --- |
| Source audit | Complete; white source misnamed but not required |
| Generation script | Complete and documented (`npm run brand:generate`) |
| Admin vectors and icons | Complete; wired into reusable `<Logo />`, sidebar, login, favicon, PWA manifest |
| Mobile app icons / splash / notification | Complete; wired through Expo SDK 58 config |
| In-app Admin logo | Complete, light + dark |
| In-app mobile logo | Complete, light + dark |
| README / docs branding | Complete |
| Automated checks | Pass: lint, typecheck, backend/admin/mobile tests and admin production build |
| Real-device icon/splash check | Required on Android/iOS; see checklist below |

## Real-device checks

Development builds and Expo Go do not fully reproduce the native splash screen. Before release:

1. Build and install a release/development build on Android and iOS.
2. Confirm the launcher icon (including Android adaptive mask) is not clipped.
3. Confirm the splash background is navy and the white lockup is centred.
4. Confirm the Android notification appears as a white silhouette, not a coloured square.
5. Check the Admin installed PWA icon, maskable icon and tab icon in light and dark browser themes.
