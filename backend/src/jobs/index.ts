import { env } from '../config/env';
import { logger } from '../lib/logger';
import { runRetentionCleanup } from './cleanup';
import { sweepStaleDrivers } from './stale-duty';

export function startJobs(): () => void {
  let sweeping = false;

  const sweep = async () => {
    if (sweeping) return;
    sweeping = true;
    try {
      await sweepStaleDrivers();
    } catch (error) {
      logger.error({ err: error }, 'Stale driver sweep failed');
    } finally {
      sweeping = false;
    }
  };

  const initialSweep = setTimeout(() => void sweep(), 5_000);
  initialSweep.unref?.();

  const staleTimer = setInterval(() => void sweep(), env.TRIP_CLEANUP_INTERVAL_MS);
  staleTimer.unref?.();

  const cleanupTimer = setInterval(
    () => {
      void runRetentionCleanup().catch((error) =>
        logger.error({ err: error }, 'Retention cleanup failed'),
      );
    },
    24 * 60 * 60 * 1000,
  );
  cleanupTimer.unref?.();

  void runRetentionCleanup().catch((error) =>
    logger.error({ err: error }, 'Initial retention cleanup failed'),
  );

  return () => {
    clearTimeout(initialSweep);
    clearInterval(staleTimer);
    clearInterval(cleanupTimer);
  };
}
