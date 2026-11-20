import { defineConfig } from 'drizzle-kit';
import 'dotenv/config';

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      'mysql://jeep:jeep_dev_password@127.0.0.1:3306/jeep_ps_tracker',
  },
  verbose: true,
  strict: true,
});
