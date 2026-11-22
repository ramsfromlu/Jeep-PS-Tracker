import 'dotenv/config';
import { z } from 'zod';

const DEV_ACCESS_SECRET = 'dev-only-access-secret-change-me-please-0123456789';
const DEV_REFRESH_SECRET = 'dev-only-refresh-secret-change-me-please-9876543210';

const booleanString = (defaultValue: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(defaultValue)
    .transform((value) => value === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_BASE_PATH: z.string().default('/api/v1'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('mysql://jeep:jeep_dev_password@127.0.0.1:3306/jeep_ps_tracker'),
  JWT_ACCESS_SECRET: z.string().min(32).optional(),
  JWT_REFRESH_SECRET: z.string().min(32).optional(),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://localhost:8081')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  PUBLIC_API_URL: z.string().default('http://localhost:4000'),
  EXPO_PUSH_ENABLED: booleanString('false'),
  EXPO_ACCESS_TOKEN: z
    .string()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  LOCATION_STALE_MINUTES: z.coerce.number().int().positive().default(3),
  LOCATION_HISTORY_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
  LOCATION_HISTORY_MIN_INTERVAL_SECONDS: z.coerce.number().int().positive().default(5),
  STOP_ALERT_RADIUS_METERS: z.coerce.number().int().positive().default(600),
  STOP_ALERT_COOLDOWN_MINUTES: z.coerce.number().int().positive().default(10),
  DEFAULT_SPEED_KMH: z.coerce.number().positive().default(18),
  TRIP_CLEANUP_INTERVAL_MS: z.coerce.number().int().positive().default(60_000),
  CHAT_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(20),
  LOGIN_RATE_LIMIT_PER_15_MIN: z.coerce.number().int().positive().default(20),
  USER_CONTENT_RATE_LIMIT_PER_10_MIN: z.coerce.number().int().positive().default(20),
  TRUST_PROXY: booleanString('false'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

if (parsed.data.NODE_ENV === 'production') {
  const missing: string[] = [];
  if (!parsed.data.JWT_ACCESS_SECRET) missing.push('JWT_ACCESS_SECRET');
  if (!parsed.data.JWT_REFRESH_SECRET) missing.push('JWT_REFRESH_SECRET');
  if (missing.length > 0) {
    throw new Error(`Missing required production secrets: ${missing.join(', ')}`);
  }
}

export const env = {
  ...parsed.data,
  JWT_ACCESS_SECRET: parsed.data.JWT_ACCESS_SECRET ?? DEV_ACCESS_SECRET,
  JWT_REFRESH_SECRET: parsed.data.JWT_REFRESH_SECRET ?? DEV_REFRESH_SECRET,
};

export type Env = typeof env;
