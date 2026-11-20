import type { Driver, Jeepney, Route, User } from '../../db/schema';
import { toJeepneyDto, type JeepneyDto } from '../routes/route.mapper';

export interface DriverDto {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string | null;
  licenseNo: string | null;
  status: Driver['status'];
  isApproved: boolean;
  approvedAt: Date | null;
  seatAvailability: number | null;
  lastSeenAt: Date | null;
  dutyStartedAt: Date | null;
  jeepney: JeepneyDto | null;
  createdAt: Date;
}

export interface PublicDriverDto {
  id: string;
  displayName: string;
  status: Driver['status'];
  isApproved: boolean;
  seatAvailability: number | null;
  lastSeenAt: Date | null;
  jeepney: JeepneyDto | null;
}

export interface DriverWithDetailsRow {
  driver: Driver;
  user: User;
  jeepney: Jeepney | null;
  route: Route | null;
}

export function toDriverDto(row: DriverWithDetailsRow): DriverDto {
  return {
    id: row.driver.id,
    userId: row.driver.userId,
    displayName: row.user.displayName,
    email: row.user.email,
    phone: row.user.phone,
    licenseNo: row.driver.licenseNo,
    status: row.driver.status,
    isApproved: row.driver.isApproved,
    approvedAt: row.driver.approvedAt,
    seatAvailability: row.driver.seatAvailability,
    lastSeenAt: row.driver.lastSeenAt,
    dutyStartedAt: row.driver.dutyStartedAt,
    jeepney: toJeepneyDto(row.jeepney, row.route),
    createdAt: row.driver.createdAt,
  };
}

export function toPublicDriverDto(row: DriverWithDetailsRow): PublicDriverDto {
  return {
    id: row.driver.id,
    displayName: row.user.displayName,
    status: row.driver.status,
    isApproved: row.driver.isApproved,
    seatAvailability: row.driver.seatAvailability,
    lastSeenAt: row.driver.lastSeenAt,
    jeepney: toJeepneyDto(row.jeepney, row.route),
  };
}
