# Deployment guide

## Backend

- Runtime: Node.js 20+.
- Required services: MySQL 8.
- Set all variables from `.env.example` in the hosting environment.
- Run migrations before starting: `npm run db:migrate --workspace backend`.
- Optional: run `npm run db:seed --workspace backend` for demo data.
- Start with `npm run start --workspace backend` (ensure `NODE_ENV=production`).
- Put the API behind HTTPS in production and restrict `CORS_ORIGINS` to the admin origin.

## Admin dashboard

- Build: `npm run build --workspace admin`.
- Serve `admin/dist` as static files from any static host or reverse proxy.
- Configure the API base URL in the admin settings or via `VITE_API_URL` at build time.

## Mobile app

- Install EAS CLI and configure a project id.
- Build a development/production client with `expo run:android` / `expo run:ios` or EAS Build.
- Background GPS and push notifications do not work in Expo Go.
- Set `EXPO_PUSH_ENABLED=true` and `EXPO_ACCESS_TOKEN` on the backend to enable push delivery.

## Database hosting

- Use any MySQL 8 compatible provider (PlanetScale, Railway, Aiven, self-hosted).
- Keep `latest_locations` and `location_history` indexes from the Drizzle migration.
- Configure `LOCATION_HISTORY_RETENTION_DAYS` and run the cleanup job (cron or the built-in interval).
- Back up the database regularly; location history is the largest table.

## Free-tier notes

- OpenStreetMap tiles are free but must respect the usage policy; cache and throttle where possible.
- Expo push is free for typical student-project volumes.
- No Redis or paid geospatial service is required.
