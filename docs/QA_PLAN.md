# QA plan

## Features to test

### Auth
- [x] Register student/driver
- [x] Login with valid/invalid credentials
- [x] Token refresh
- [x] Logout
- [x] Role-based access (student cannot access admin endpoints)
- [x] Pending driver login behavior

### Location
- [x] Driver goes on duty → location stored and broadcast
- [x] Student sees jeep on map
- [x] ETA calculation
- [x] Stale detection
- [x] Offline queueing
- [ ] Background GPS (needs physical device)

### Chat
- [x] Create conversation
- [x] Send/receive messages
- [x] Delivered/read status
- [x] Rate limiting
- [x] Access control

### Admin
- [x] CRUD stops, routes, jeepneys
- [x] Driver approval/rejection
- [x] Live map
- [x] Reports triage
- [x] SOS alerts
- [x] Analytics

### Mobile Student
- [x] Home map with jeep markers
- [x] Route/stop selection
- [x] Nearest jeep + ETA
- [x] Chat
- [x] Favorites
- [x] Alerts/subscriptions
- [x] Notifications
- [x] Profile/settings

### Mobile Driver
- [x] Duty toggle
- [x] Status buttons
- [x] Seats
- [x] GPS indicator
- [x] Chat
- [x] SOS
- [x] Trips

## Test environments
- Backend: Node 20+, MySQL 8.4
- Admin: Chrome/Firefox on 1280px+ laptop
- Mobile: Expo Go for UI, development build for full features
