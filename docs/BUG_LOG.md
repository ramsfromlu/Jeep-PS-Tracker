# Bug log

Format: ID, area, severity, steps, expected, actual, evidence, status.

## Known limitations / setup notes

- Test database: `jeep_ps_tracker_test` on MySQL 8.4.9 port 3307.
- Backend running on port 4000 against the test database.
- Admin running on port 5173.
- Expo mobile not run in this verification pass.

## Findings

### BUG-001 (Low): Favorite delete returns 200 with updated list instead of 404 for non-existent ID
- **Area:** Backend / Favorites
- **Severity:** Low
- **Steps:** DELETE /api/v1/favorites/:nonExistentId as authenticated student
- **Expected:** 404 Not Found
- **Actual:** 200 OK with updated favorites list (silent no-op)
- **Evidence:** Integration test `IDOR: student cannot delete another user favorite`
- **Status:** Documented (not fixed; low severity, no data loss)