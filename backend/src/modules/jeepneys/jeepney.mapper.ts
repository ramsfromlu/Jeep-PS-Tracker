import { randomUUID } from 'node:crypto';
import type { JeepneyDto } from '../routes/route.mapper';
import { toJeepneyDto } from '../routes/route.mapper';
import type { JeepneyRow } from './jeepney.repository';

export interface AssignedDriverSummary {
  id: string;
  displayName: string;
  status: string;
  isApproved: boolean;
}

export interface AdminJeepneyDto extends JeepneyDto {
  assignedDriver: AssignedDriverSummary | null;
}

export function toAdminJeepneyDto(row: JeepneyRow): AdminJeepneyDto {
  const base = toJeepneyDto(row.jeepney, row.route)!;
  return {
    ...base,
    assignedDriver:
      row.driverId && row.driverName
        ? {
            id: row.driverId,
            displayName: row.driverName,
            status: row.driverStatus ?? 'offline',
            isApproved: row.driverApproved ?? false,
          }
        : null,
  };
}

export const newJeepneyId = (): string => randomUUID();
