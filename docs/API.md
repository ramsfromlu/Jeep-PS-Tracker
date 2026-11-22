# API contract

Base URL: `http://<host>:4000/api/v1` · WebSocket: `ws://<host>:4000` (path `/socket.io`)

Success responses are `{ "data": ... }`; lists add pagination:
`{ "data": { "items": [], "page": 1, "pageSize": 20, "total": 0 } }`.
Errors are:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid input", "details": [], "requestId": "..." } }
```

Auth: `Authorization: Bearer <accessToken>`.

## Auth

| Method | Path | Role | Body / notes |
| --- | --- | --- | --- |
| POST | `/auth/register` | public | `{email,password,displayName,phone?,role:"student"|"driver",licenseNo?}`. Drivers are created unapproved. |
| POST | `/auth/login` | public | `{email,password}` → `{user,driver?,accessToken,refreshToken}` |
| POST | `/auth/refresh` | public | `{refreshToken}` rotates and returns a new pair |
| POST | `/auth/logout` | any | `{refreshToken}` revokes it |
| GET | `/auth/me` | any | `{user,driver?}` |
| PATCH | `/auth/me` | any | `{displayName?,phone?}` |

`user`: `{id,email,displayName,phone,role,isActive,createdAt}`.
`driver` includes `{id,status,isApproved,jeepney,route,lastSeenAt,seatAvailability}`.

## Routes & stops (public read, admin write)

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/routes?active=true` | public | routes with stop count and ordered stops |
| GET | `/routes/:id` | public | route + ordered stops |
| GET | `/routes/:id/live` | public | active jeepneys + latest locations + stop list + typical trip stats |
| GET | `/stops?q=` | public | active stops, optional name search |
| POST | `/routes` | admin | `{code,name,description?,origin,destination,color?,isActive?}` |
| PATCH | `/routes/:id` | admin | partial route |
| DELETE | `/routes/:id` | admin | soft-disable (`isActive=false`) |
| PUT | `/routes/:id/stops` | admin | `{stops:[{stopId,sequence}]}` replaces ordering atomically |
| POST | `/stops` | admin | `{name,lat,lng,isActive?}` |
| PATCH | `/stops/:id` | admin | partial stop |
| DELETE | `/stops/:id` | admin | soft-disable |

## Jeepneys & drivers

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/jeepneys` | admin | list |
| POST | `/jeepneys` | admin | `{plateNo,bodyNo?,model?,capacity?,routeId?,isActive?}` |
| PATCH | `/jeepneys/:id` | admin | partial |
| DELETE | `/jeepneys/:id` | admin | soft-disable |
| PATCH | `/jeepneys/:id/assign` | admin | `{driverId|null}` |
| GET | `/drivers/me` | driver | profile + active trip |
| PATCH | `/drivers/me` | driver | `{licenseNo?,seatAvailability?}` |
| POST | `/drivers/me/duty` | driver | `{status:"on_route"|"full"|"on_break"|"offline",jeepneyId?,seatAvailability?}`. Online requires approval + jeepney. |
| GET | `/drivers/me/trips?page&pageSize` | driver | trip history |
| GET | `/drivers/:id` | any auth | public driver summary (name, jeepney, route, status) |
| GET | `/drivers/me/messages/count` | driver | unread total (badge) |

## Locations

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/locations` | driver | `{lat,lng,speed?,heading?,accuracy?,recordedAt?,jeepneyId?}`; must be on duty |
| POST | `/locations/batch` | driver | `{points:[...]}` up to 200; ordered, accepts partial |
| GET | `/locations/live?routeId=` | auth | all active jeepneys (optionally one route) |
| GET | `/locations/nearest?lat&lng&routeId?&stopId?&limit?` | auth | Haversine distance + ETA |
| GET | `/locations/history?jeepneyId&from&to&limit` | admin/driver-own | recent points |
| GET | `/analytics/routes` | admin | per-route active counts, completed trips, avg duration/speed |
| GET | `/admin/live` | admin | all active jeeps + status + sos |
| POST | `/admin/locations/cleanup` | admin | run history retention now |

`location:update` payload:

```json
{
  "jeepneyId": "uuid", "driverId": "uuid", "routeId": "uuid|null",
  "lat": 14.5995123, "lng": 120.9842195, "speed": 22.4, "heading": 87.1,
  "accuracy": 8, "recordedAt": "2026-01-01T05:00:00.000Z", "receivedAt": "..."
}
```

## Conversations & messages

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/conversations` | auth | inbox with counterpart, last message, unread count |
| POST | `/conversations` | student | `{driverId}` → finds/creates the pair conversation |
| GET | `/conversations/:id/messages?before=&limit=` | member | newest page, returned ascending |
| POST | `/conversations/:id/messages` | member | `{body}` ≤ 1000 chars, 20/min sender limit |
| POST | `/conversations/:id/read` | member | marks all incoming read |
| POST | `/conversations/:id/delivered` | member | `{messageIds:[]}` REST fallback for ack |

Message: `{id,conversationId,senderId,body,status,createdAt,deliveredAt,readAt}`.
Sending emits `message:new` to `conversation:<id>` and each participant's `user:<id>` room.

## Favorites, subscriptions, alerts, push

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/favorites` | student | routes + jeepneys with live presence |
| POST | `/favorites` | student | `{routeId?|jeepneyId?}` |
| DELETE | `/favorites/:id` | student | |
| GET | `/subscriptions/routes` | student | with `isActiveNow` |
| POST | `/subscriptions/routes` | student | `{routeId,notifyOnDuty?}` |
| DELETE | `/subscriptions/routes/:routeId` | student | |
| GET | `/alerts/stops` | student | |
| POST | `/alerts/stops` | student | `{routeId,stopId,radiusMeters?}` (50–3000) |
| DELETE | `/alerts/stops/:id` | student | |
| POST | `/notifications/token` | any | `{token,platform:"android"|"ios"}` |
| DELETE | `/notifications/token` | any | `{token}` |
| GET | `/notifications` | any | last 30 in-app notifications for this user |
| POST | `/notifications/read` | any | marks all unread notifications for this user as read |

## Reports, SOS, admin

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/reports` | auth | `{driverId?,jeepneyId?,category,description}` |
| GET | `/reports/mine` | auth | own reports |
| GET | `/admin/reports?status=` | admin | |
| PATCH | `/admin/reports/:id` | admin | `{status,adminNote?}` |
| POST | `/sos` | driver | `{lat?,lng?,message?}` → admin push + socket |
| GET | `/sos/active` | admin | |
| POST | `/sos/:id/acknowledge` | admin | |
| POST | `/sos/:id/resolve` | admin | |
| GET | `/admin/stats` | admin | dashboard counters |
| GET | `/admin/drivers?approval=pending|approved|all` | admin | pending queue |
| POST | `/admin/drivers/:id/approve` | admin | `{jeepneyId?}` |
| POST | `/admin/drivers/:id/reject` | admin | deactivates user and driver |
| PATCH | `/admin/drivers/:id` | admin | `{jeepneyId?,isApproved?,status?}` |
| GET | `/admin/users?role=` | admin | |

## Waiting requests

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/waiting` | student | `{routeId, stopId}`; one active request per student, 15-minute expiry |
| DELETE | `/waiting/:id` | student | cancel own request |
| GET | `/waiting/counts?routeId=` | auth | waiting counts per stop |

## Announcements

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/announcements` | auth | active announcements for the current user |
| GET | `/announcements/all` | admin | all announcements |
| POST | `/announcements` | admin | `{title, message, severity?, routeId?, startsAt?, endsAt?}` |
| PATCH | `/announcements/:id` | admin | partial update |
| DELETE | `/announcements/:id` | admin | remove |
| POST | `/announcements/:id/read` | auth | mark as read |

## Share my trip

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/share` | auth | `{jeepneyId?, routeId?, expiresInMinutes?}`; at least one target |
| GET | `/share` | auth | list own share links |
| DELETE | `/share/:id` | auth | revoke a link immediately |
| GET | `/share/:token` | public | latest shared location; 404 when expired/revoked |

## Driver ratings and crowd reports

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/ratings` | auth | `{driverId, tripId?, rating: 'up'\|'down', comment?}` |
| GET | `/ratings/drivers/:driverId` | auth | `{up, down, total, score}` |
| POST | `/crowd` | auth | `{jeepneyId, level: 'low'\|'medium'\|'high'}` |
| GET | `/crowd/:jeepneyId` | auth | most-reported level in the last 15 minutes |

## Fares

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/fare` | auth | list fare rules |
| POST | `/fare` | admin | `{routeId, baseFare, perStopFare?, studentDiscountPct?, pwdDiscountPct?, seniorDiscountPct?}` |
| PATCH | `/fare/:id` | admin | partial update, including `isActive` |
| DELETE | `/fare/:id` | admin | remove a rule |
| POST | `/fare/calculate` | auth | `{routeId, fromStopId, toStopId, passengerType?: 'regular'\|'student'\|'pwd'\|'senior'}` |

## Daily reminders

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/reminders/me` | auth | current preference (defaults to off, 07:00, Mon-Fri) |
| PUT | `/reminders/me` | auth | `{enabled, timeLocal: 'HH:MM', daysOfWeek: [1-7]}`; evaluated in Asia/Manila |

## Lost and found

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| POST | `/lost-found` | auth | `{description (10-1000 chars), routeId?, jeepneyId?}` |
| GET | `/lost-found/mine` | auth | own reports |
| GET | `/lost-found?status=` | admin | all reports, optional `open\|claimed\|closed` |
| PATCH | `/lost-found/:id` | admin | `{status?, response?}`; response is shown to the student |

## Driver daily summary

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/drivers/me/summary?date=YYYY-MM-DD` | driver | trips, distance, active minutes, ratings and routes for the day (defaults to today in Asia/Manila) |

## Public jeepney info (QR scans)

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/jeepneys/:jeepneyId/public` | public | plate, body number, capacity, route and driver first name only |

## Admin demand analytics

| Method | Path | Role | Notes |
| --- | --- | --- | --- |
| GET | `/admin/analytics/demand` | admin | 24 hourly waiting buckets, per-route demand, crowd distribution (24h), open lost & found count |

## Rate limits and retention

- Global API limit: 600 requests/minute per client; login: 20 per 15 minutes; chat: 20 messages/minute
  per user (MySQL-backed).
- User-generated submissions: 20 per 10 minutes per authenticated user by default
  (`USER_CONTENT_RATE_LIMIT_PER_10_MIN`). Applies to `POST /waiting`, `/share`, `/ratings`, `/crowd`,
  `/reports`, `/sos` and `/lost-found`. Exceeding the limit returns `429 RATE_LIMITED`.
- Retention: waiting requests and share links 7 days, archived announcements 30 days after end,
  crowd reports 1 day, ratings 180 days, closed lost & found 90 days, notifications 60 days,
  location history 30 days. Expired refresh tokens are removed immediately.

## WebSocket

Connect with `auth: { token: accessToken }` (or `Authorization` header). Handshake errors:
`UNAUTHORIZED`, `FORBIDDEN`.

Client → server:

| Event | Payload | Ack |
| --- | --- | --- |
| `route:subscribe` | `{routeId}` | `{ok, snapshot:[location]}` |
| `route:unsubscribe` | `{routeId}` | `{ok}` |
| `jeepney:subscribe` | `{jeepneyId}` | `{ok}` |
| `conversation:subscribe` | `{conversationId}` | `{ok}` / `{ok:false,error}` |
| `location:push` | location body | `{ok,accepted,reason?}` |
| `chat:typing` | `{conversationId,isTyping}` | – |
| `message:delivered` | `{conversationId,messageIds}` | `{ok}` |
| `message:read` | `{conversationId}` | `{ok}` |

Server → client:

| Event | Payload |
| --- | --- |
| `location:update` | location payload above |
| `driver:status` | `{driverId,jeepneyId,routeId,status,seatAvailability,lastSeenAt}` |
| `jeepney:offline` | `{jeepneyId,driverId,lastSeenAt}` |
| `message:new` | `{message,conversation}` |
| `message:status` | `{conversationId,messageIds,status,at}` |
| `chat:typing` | `{conversationId,userId,isTyping}` |
| `sos:alert` | `{id,driverId,driverName,jeepneyId,plateNo,lat,lng,message,createdAt}` |
| `sos:update` | `{id,status}` |
| `report:new` | `{id,category,createdAt}` (admins) |
| `notification` | `{type,title,body,data}` (also delivered as Expo push) |
| `route:duty` | `{routeId,driverId,jeepneyId,status}` |
