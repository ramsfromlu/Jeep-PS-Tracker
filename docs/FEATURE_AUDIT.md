# Feature audit

## Existing features (do not rebuild)

### Backend
- Auth: register, login, refresh, logout, me, update profile, JWT access + rotating refresh tokens
- Drivers: profile, duty toggle, trips, public driver, unread count
- Routes: CRUD, stops ordering, soft delete
- Stops: CRUD, soft delete (deleted_at), list with active filter
- Jeepneys: CRUD, assignment
- Locations: ingest (single + batch), live snapshot, nearest search, history, retention cleanup
- Notifications: push token register/remove, in-app notification list, mark all read
- Alerts: stop alerts (proximity), route subscriptions
- Conversations: create/find, messages, read/delivered, typing, rate limiting
- Favorites: routes + jeepneys
- Reports: create, list mine, admin triage
- SOS: raise, active list, acknowledge, resolve
- Admin: stats, live map, users, drivers, trips, analytics, reports, SOS
- Socket.IO: location:update, driver:status, jeepney:offline, route:duty, message:new, message:status, chat:typing, sos:alert, sos:update, report:new, notification
- Jobs: stale duty sweep, location history cleanup

### Admin dashboard
- Login, layout with sidebar, dashboard, live map, routes, stops, jeepneys, drivers, users, reports, SOS, analytics, settings
- LocationPicker with Nominatim search, map click/drag, coordinate sync
- Stop soft delete with confirmation modal

### Mobile (Student)
- Login/register, home map, route/stop selection, nearest jeep, ETA, tracking, chat, favorites, alerts, notifications, reports, profile

### Mobile (Driver)
- Login/register, duty toggle, status buttons, seats, GPS tracking, offline queue, chat, SOS, trips, profile

### Database tables (19)
users, refresh_tokens, drivers, jeepneys, routes, stops, route_stops, latest_locations, location_history, conversations, messages, favorites, route_subscriptions, stop_alerts, trips, reports, sos_alerts, notification_tokens, notifications

## Tier 1–3 expansion — delivered

All features below are complete across database, backend, admin, mobile, i18n, tests and docs.
See `docs/FEATURES.md` for implementation details and `docs/API.md` for endpoint contracts.

1. Waiting request ("Naghihintay ako rito")
2. Arrival board per stop
3. Announcements
4. Share my trip
5. QR code per jeepney
6. Driver rating and feedback
7. Crowd report
8. Trip planner
9. Fare info and calculator
10. Data saver / low-bandwidth mode
11. Daily reminders
12. Driver daily summary
13. Demand and coverage analytics
14. Lost and found

Migrations added: `0002_waiting_requests.sql`, `0003_announcements.sql`, `0004_share_links.sql`,
`0005_ratings_crowd.sql`, `0006_fare_lostfound.sql`, `0007_reminders.sql`.
