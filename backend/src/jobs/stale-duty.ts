import { env } from '../config/env';
import { logger } from '../lib/logger';
import { findStaleOnDutyDrivers } from '../modules/drivers/driver.repository';
import { forceOffline } from '../modules/drivers/driver.service';

export async function sweepStaleDrivers(): Promise<number> {
  const cutoff = new Date(Date.now() - env.LOCATION_STALE_MINUTES * 60 * 1000);
  const stale = await findStaleOnDutyDrivers(cutoff);

  for (const row of stale) {
    try {
      await forceOffline(row, 'stale_location');
    } catch (error) {
      logger.error({ err: error, driverId: row.driver.id }, 'Failed to force stale driver offline');
    }
  }

  if (stale.length > 0) {
    logger.info({ count: stale.length, cutoff }, 'Stale drivers forced offline');
  }
  return stale.length;
}
