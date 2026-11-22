# UX audit

## Method
Static audit of the current admin, mobile, and backend-facing flows, plus the existing component and screen structure. Issues are prioritized High / Medium / Low.

## Admin dashboard

### Dashboard
- High: summary cards and compact map exist, but the "needs attention" list is not consistently surfaced as the primary action area.
- Medium: page header style varies slightly between pages.
- Low: chart labels are small on laptop screens.

### Live map
- High: marker legend and stale-state treatment need to be more explicit.
- Medium: route/status filters are useful but visually dense.
- Low: selected jeep details panel can be pushed below the fold on small laptops.

### Routes
- Medium: route list and stop ordering are functional but visually heavy.
- Low: empty state wording is inconsistent.

### Stops
- High: create/edit modal combines coordinate inputs, map, and search; layout can overflow on smaller laptops.
- Medium: delete/disable actions are close together and need clearer danger separation.
- Low: map height is modest.

### Jeepneys
- Medium: assignment flow is not visually obvious.
- Low: status pills are inconsistent with drivers page.

### Drivers
- High: pending approvals need a stronger badge and empty state.
- Medium: force-offline and reassignment actions are grouped but not clearly separated.

### Users
- Low: table density is acceptable but filters need clearer labels.

### Reports
- Medium: status triage and admin notes need clearer visual hierarchy.

### SOS
- High: active SOS alerts need stronger visual urgency and unread count badge in navigation.

### Analytics
- Low: charts are readable but lack empty states for zero data.

### Settings
- Low: API health and push test are functional but not grouped clearly.

## Student mobile app

### Home
- High: map is the primary surface, but nearest-jeep details and ETA need to be more immediately visible.
- High: loading, offline, and permission-denied states need clearer full-screen treatment.
- Medium: route chips can overflow on small screens.
- Low: marker differentiation between stops and jeeps can be improved.

### Track
- Medium: ETA card is clear, but driver details and stale warnings compete for attention.
- Low: empty/offline state wording can be simpler.

### Favorites
- Medium: empty state is good but favorite removal affordance is small.
- Low: active-now indicator needs stronger contrast.

### Alerts
- Medium: modal option lists are long on small screens.
- Low: success notices are easy to miss.

### Chat
- High: keyboard handling and quick replies need to remain visible and tappable.
- Medium: read receipts are subtle.
- Low: empty conversation state can be friendlier.

### Notifications
- Medium: unread indicators are subtle.
- Low: notification tap targets can be larger.

### Profile
- Medium: settings groups are clear but push status text is long.
- Low: avatar and role badge spacing can improve.

## Driver mobile app

### Duty
- High: duty state is visible but could be more glanceable with a colored header.
- High: SOS needs press-and-hold protection.
- Medium: GPS and connection status need stronger visual hierarchy.
- Low: queue count text is technical.

### Trips
- Medium: trip cards are readable but dense.
- Low: empty state is good.

### Chat
- High: quick replies must remain above the keyboard.
- Medium: unread badges need stronger contrast.

### Profile
- Medium: same issues as student profile.

## Cross-cutting
- High: inconsistent spacing, button styles, and status colors across apps.
- High: several screens lack explicit empty/error/offline states.
- Medium: icon usage is mostly consistent but button placement varies.
- Medium: accessibility labels and focus states need improvement in admin.
- Low: Filipino translations exist for most flows but admin is English-only, which is acceptable for staff.
