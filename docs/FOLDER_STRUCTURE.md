# Folder structure

```
jeep-ps-tracker/
├── backend/
│   ├── drizzle/                 # generated SQL migrations (committed)
│   ├── src/
│   │   ├── config/env.ts        # Zod-validated environment
│   │   ├── db/
│   │   │   ├── schema.ts        # Drizzle MySQL schema
│   │   │   ├── client.ts        # pool + drizzle instance
│   │   │   └── seed.ts          # realistic seed data
│   │   ├── lib/                 # pure helpers: geo, eta, jwt, password, ids, errors, logger
│   │   ├── middleware/          # auth, roles, validate, error, rate limits
│   │   ├── modules/
│   │   │   ├── auth/           # routes/controller/service/repository
│   │   │   ├── drivers/
│   │   │   ├── jeepneys/
│   │   │   ├── routes/
│   │   │   ├── stops/
│   │   │   ├── locations/
│   │   │   ├── conversations/
│   │   │   ├── favorites/
│   │   │   ├── alerts/
│   │   │   ├── notifications/
│   │   │   ├── reports/
│   │   │   ├── sos/
│   │   │   ├── trips/
│   │   │   └── admin/
│   │   ├── sockets/             # handshake auth, rooms, events
│   │   ├── jobs/                # stale-duty sweeper, retention cleanup
│   │   ├── app.ts               # express app
│   │   └── server.ts            # http + socket bootstrap
│   └── tests/                   # unit tests (no DB) + integration (opt-in)
├── mobile/
│   ├── App.tsx
│   ├── app.json                 # Expo config incl. background location permissions
│   └── src/
│       ├── api/                 # axios client, endpoints, socket service
│       ├── components/          # map, buttons, cards, badges
│       ├── context/             # auth, settings, live tracking
│       ├── hooks/
│       ├── navigation/
│       ├── screens/             # auth, student, driver, shared
│       ├── services/            # background location, offline queue, notifications
│       ├── theme/               # light/dark tokens
│       └── i18n/                # en / fil
├── admin/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── styles/
├── docs/
├── infra/
│   ├── docker-compose.yml
│   └── init.sql
└── README.md
```

Conventions: feature folders own `*.routes.ts`, `*.controller.ts`, `*.service.ts`,
`*.repository.ts`, `*.schemas.ts`. Shared HTTP helpers live in `lib/http.ts`.
No barrel files in the backend to keep import graphs explicit. Admin/mobile use small local
component indexes only where it improves readability.
