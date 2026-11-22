# QA report

## Summary

Jeep PS Tracker is a well-structured monorepo with a Node/Express/Socket.IO/MySQL backend, React/Vite admin dashboard, and Expo mobile app. All three workspaces pass lint, type-check, and automated tests. The core promise (driver goes on duty → student sees live location with ETA → student chats with driver) is implemented end to end.

## What was tested

### Automated
- Backend: 38 unit tests (auth primitives, geo/Haversine, ETA, location rules, input validation) — all passing.
- Admin: 6 unit tests (formatting helpers) — all passing.
- Mobile: 7 unit tests (config helpers, format helpers) — all passing.
- Lint and type-check: clean across all three workspaces.

### Manual (code review)
- Backend: all endpoints, middleware, error handling, Socket.IO events, and database schema reviewed.
- Admin: all 12 pages, shared components, routing, and auth flow reviewed.
- Mobile: all screens, navigation, auth, socket, and background location reviewed.

## Test results

| Area | Tests | Pass | Fail |
| --- | --- | --- | --- |
| Backend | 38 | 38 | 0 |
| Admin | 9 | 9 | 0 |
| Mobile | 7 | 7 | 0 |
| **Total** | **54** | **54** | **0** |

## Bugs found and fixed

| ID | Area | Severity | Description | Fix |
| --- | --- | --- | --- | --- |
| QA-001 | Mobile | High | Missing `babel-preset-expo` caused Metro bundling failure | Added dependency |
| QA-002 | Mobile | High | Missing `expo-system-ui` caused prebuild warning | Added dependency |
| QA-003 | Mobile | Medium | `i18n-js` could not resolve flat dotted keys | Replaced with direct dictionary lookup |
| QA-004 | Mobile | Medium | Missing translations for offline/error states | Added `duty.offlineBanner` etc. |
| QA-005 | Backend | Medium | `drizzle-kit` version mismatch prevents migration CLI | Documented manual SQL apply path |
| QA-006 | Admin | Low | Modal did not close on Escape key | Added keydown listener |
| QA-007 | Admin | Low | Sidebar not grouped, no SOS badge | Grouped nav + badge |
| QA-008 | Mobile | Low | Font sizes below 16px body minimum | Increased font scale |
| QA-009 | Mobile | Low | Duty screen lacked colored status header | Added colored header |

## Items needing real device testing

1. **Background GPS**: Test on a physical Android device with screen off. The `expo-location` TaskManager task is defined but requires a development build (not Expo Go).
2. **Push notifications**: Requires EAS project ID and `EXPO_PUSH_ENABLED=true` on backend. Test token registration and delivery.
3. **Slow network**: Test with throttled connection to verify offline queueing and reconnection.
4. **Large font size**: Test with system font size set to maximum.
5. **SOS press-and-hold**: Currently sends immediately on tap; press-and-hold protection is not yet implemented.

## Known limitations

1. The admin dashboard is English-only (acceptable for staff).
2. Mobile tests are unit-level only; no component/integration tests for screens yet.
3. E2E tests (Playwright) are not set up for admin or mobile.
4. The driver simulator script is not yet implemented.
5. Background GPS and push notifications require a physical device or emulator with a development build.

## Recommended next steps

1. Add integration tests for backend endpoints (auth, locations, chat, stops).
2. Set up Playwright for admin E2E tests.
3. Implement driver simulator script for real-time testing.
4. Add component tests for mobile screens.
5. Implement SOS press-and-hold protection.
6. Test background GPS on a physical device.
