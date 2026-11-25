/** Dashboard period tabs use Asia/Manila calendar boundaries (UTC+8, no DST). */
export type AdminOverviewPeriod = 'today' | 'week' | 'month' | 'year';

export interface PeriodRange {
  from: Date;
  to: Date;
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Convert a Manila calendar date to the UTC instant that starts that day. */
function manilaMidnight(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) - MANILA_OFFSET_MS;
}

/**
 * Inclusive-from, exclusive-to window for a dashboard period. `today` starts at
 * Manila midnight, `week` on Monday, `month` on the 1st and `year` on January 1st.
 */
export function periodRange(period: AdminOverviewPeriod, now = new Date()): PeriodRange {
  const shifted = new Date(now.getTime() + MANILA_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();

  let from: number;
  switch (period) {
    case 'today':
      from = manilaMidnight(year, month, day);
      break;
    case 'week': {
      const mondayOffset = (shifted.getUTCDay() + 6) % 7;
      from = manilaMidnight(year, month, day - mondayOffset);
      break;
    }
    case 'month':
      from = manilaMidnight(year, month, 1);
      break;
    case 'year':
      from = manilaMidnight(year, 1, 1);
      break;
  }

  return { from: new Date(from), to: now };
}
