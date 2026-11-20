# Risk list and mitigations

| # | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | Android kills background location | Jeep disappears while driver screen is off | expo-location foreground service + persistent notification, `timeInterval` 10 s, low-power balanced accuracy, offline queue, stale-duty sweeper + "last seen" UI |
| 2 | GPS drift / tunnels | Marker jumps, false proximity alerts, inflated distance | accuracy filter (≤ 100 m stored, low accuracy excluded from ETA), speed clamp, duplicate/out-of-order rejection, proximity cooldown, client marker interpolation |
| 3 | Weak signal / dead zones | Lost updates, failed chat | AsyncStorage location queue flushed in order on reconnect; socket auto-reconnect with backoff; REST chat fallback; server tolerates out-of-order batches |
| 4 | Stale duty (driver forgets to go offline) | Students chase a parked jeep | Sweeper every 60 s offline after `LOCATION_STALE_MINUTES` (default 3), closes trip, broadcasts `jeepney:offline` |
| 5 | Fake GPS / spoofed driver | Wrong locations | Server validates duty/assignment, clamps timestamps, ignores impossible jumps (> 2 km between points within 5 s is still stored for audit but not broadcast; see location service). Driver approval by admin |
| 6 | Chat spam / abuse | Harassment, notification spam | 20 messages/minute DB-backed limit, 1000-char limit, auth membership checks, report flow |
| 7 | Privacy leak of location history | Student safety | History endpoints restricted to admin and owning driver; latest location only exposed while active; location stops at duty-off |
| 8 | OSM tile usage policy | Map tiles blocked in production | Document production tile provider/self-hosting; default free OSM tiles for school demo only; no Google API key required |
| 9 | Expo Go limitations | Background GPS/push unavailable in Expo Go | Document development builds (`npx expo run:android` / EAS) for full functionality; app degrades gracefully |
| 10 | MySQL free-tier limits | Storage/quota exhaustion | Separate hot/cold tables, 30-day retention job, composite indexes, batch cleanup |
| 11 | Socket.IO single instance | Cannot scale horizontally | MVP runs one instance; document Redis adapter path; DB remains source of truth so reconnect recovers |
| 12 | Push delivery failures | Student misses "near stop" alert | Push is best-effort; local in-app banner + live marker always works; tokens cleaned on failure |
| 13 | In-memory login rate limiter | Resets on restart / per instance | Documented; chat uses DB-backed limiter; add Redis for multi-instance |
| 14 | Clock skew on driver phones | Out-of-order points | Accept ±2 min skew, otherwise server timestamp; reject points older than latest |
| 15 | Filipino/English copy gaps | Confusing UI | Typed i18n keys, English complete, Filipino complete for UI strings; fallback to English |
| 16 | Admin abuse | Data loss | Soft-delete for routes/stops/jeepneys; role checks; no destructive user deletion endpoint |
| 17 | Free hosting cold starts | First request slow | Document uptime ping; mobile retry/backoff and optimistic UI |
| 18 | `latest_locations` and history divergence | Inconsistent map | Same transaction for upsert + history append; history throttle only affects append |
