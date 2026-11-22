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
