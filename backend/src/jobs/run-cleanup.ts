import { loadEnvFile } from 'node:process';
import { checkDatabase, closeDatabase } from '../db/client';
import { logger } from '../lib/logger';
import { runRetentionCleanup } from './cleanup';

try {
  loadEnvFile?.('.env');
} catch {
  // .env is optional when variables come from the environment.
}

async function main(): Promise<void> {
  await checkDatabase();
  await runRetentionCleanup();
  await closeDatabase();
  logger.info('Manual retention cleanup completed');
}

main().catch((error) => {
  logger.error({ err: error }, 'Manual cleanup failed');
  process.exitCode = 1;
});
