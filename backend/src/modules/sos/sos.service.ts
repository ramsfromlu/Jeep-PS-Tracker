import { randomUUID } from 'node:crypto';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors';
import { emitToAdmins, emitToUser } from '../../realtime/emitter';
import { sendPushToUsers } from '../notifications/notification.service';
import { listAdminUserIds } from '../notifications/notification.repository';
import { findDriverByUserId } from '../drivers/driver.repository';
import { findLatestRaw } from '../locations/location.repository';
import {
  countActiveSos,
  findRecentActiveSos,
  findSos,
  insertSos,
  listActiveSos,
  updateSos,
} from './sos.repository';
import type { SosCreateInput } from './sos.schemas';

function toDto(row: NonNullable<Awaited<ReturnType<typeof findSos>>>) {
  return {
    id: row.sos.id,
    driverId: row.sos.driverId,
    driverName: row.driverName,
    driverUserId: row.driverUserId,
    jeepneyId: row.sos.jeepneyId,
    plateNo: row.plateNo,
    routeId: row.sos.routeId,
    routeName: row.routeName,
    lat: row.sos.lat,
    lng: row.sos.lng,
    message: row.sos.message,
    status: row.sos.status,
    acknowledgedAt: row.sos.acknowledgedAt,
    resolvedAt: row.sos.resolvedAt,
    createdAt: row.sos.createdAt,
  };
}

export async function raiseSos(userId: string, input: SosCreateInput) {
  const driverRow = await findDriverByUserId(userId);
  if (!driverRow) throw forbidden('Driver profile not found', 'DRIVER_PROFILE_MISSING');
  if (!driverRow.driver.isApproved) {
    throw forbidden('Driver account is not approved', 'DRIVER_NOT_APPROVED');
  }
  if (!driverRow.driver.jeepneyId) {
    throw badRequest('No jeepney assigned', 'JEEPNEY_REQUIRED');
  }

  const recent = await findRecentActiveSos(
    driverRow.driver.id,
    new Date(Date.now() - 2 * 60 * 1000),
  );
  if (recent) {
    throw conflict('An SOS is already active. The admin has been alerted.', 'SOS_ACTIVE');
  }

  const latest = await findLatestRaw(driverRow.driver.jeepneyId);
  const sos = await insertSos({
    id: randomUUID(),
    driverId: driverRow.driver.id,
    jeepneyId: driverRow.driver.jeepneyId,
    routeId: driverRow.jeepney?.routeId ?? null,
    lat: input.lat ?? latest?.lat ?? null,
    lng: input.lng ?? latest?.lng ?? null,
    message: input.message ?? null,
    status: 'active',
  });

  const row = sos ? await findSos(sos.sos.id) : null;
  if (!row) throw notFound('SOS could not be created');

  const dto = toDto(row);
  emitToAdmins('sos:alert', dto);

  const adminIds = await listAdminUserIds();
  await sendPushToUsers(adminIds, {
    type: 'sos',
    title: `SOS: ${row.driverName} (${row.plateNo})`,
    body: row.sos.message ?? 'Driver pressed the emergency button. Open the dashboard now.',
    data: {
      screen: 'admin-sos',
      sosId: row.sos.id,
      driverId: row.sos.driverId,
      jeepneyId: row.sos.jeepneyId,
    },
  });

  return dto;
}

export async function getActiveSos() {
  const rows = await listActiveSos();
  return rows.map(toDto);
}

export async function acknowledgeSos(adminId: string, sosId: string) {
  const existing = await findSos(sosId);
  if (!existing) throw notFound('SOS not found', 'SOS_NOT_FOUND');
  if (existing.sos.status === 'resolved') throw conflict('SOS is already resolved', 'SOS_RESOLVED');

  const updated = await updateSos(sosId, {
    status: 'acknowledged',
    acknowledgedBy: adminId,
    acknowledgedAt: new Date(),
  });

  const dto = toDto(updated!);
  emitToAdmins('sos:update', { id: sosId, status: 'acknowledged' });
  emitToUser(updated!.driverUserId, 'sos:update', { id: sosId, status: 'acknowledged' });

  await sendPushToUsers([updated!.driverUserId], {
    type: 'sos_ack',
    title: 'Admin received your SOS',
    body: 'Stay safe. The admin is responding to your emergency.',
    data: { screen: 'driver-home', sosId },
  });

  return dto;
}

export async function resolveSos(adminId: string, sosId: string) {
  const existing = await findSos(sosId);
  if (!existing) throw notFound('SOS not found', 'SOS_NOT_FOUND');
  if (existing.sos.status === 'resolved') return toDto(existing);

  const updated = await updateSos(sosId, {
    status: 'resolved',
    acknowledgedBy: existing.sos.acknowledgedBy ?? adminId,
    acknowledgedAt: existing.sos.acknowledgedAt ?? new Date(),
    resolvedAt: new Date(),
  });

  const dto = toDto(updated!);
  emitToAdmins('sos:update', { id: sosId, status: 'resolved' });
  emitToUser(updated!.driverUserId, 'sos:update', { id: sosId, status: 'resolved' });

  await sendPushToUsers([updated!.driverUserId], {
    type: 'sos_resolved',
    title: 'SOS closed',
    body: 'The admin marked your emergency as resolved. Stay safe.',
    data: { screen: 'driver-home', sosId },
  });

  return dto;
}

export async function getActiveSosCount(): Promise<number> {
  return countActiveSos();
}
