import { conflict, notFound, badRequest } from '../../lib/errors';
import { findRoute } from '../routes/route.repository';
import { findDriverById } from '../drivers/driver.repository';
import { toAdminJeepneyDto, type AdminJeepneyDto } from './jeepney.mapper';
import {
  assignDriverToJeepney,
  disableJeepneyRow,
  findJeepneyByPlate,
  findJeepneyRow,
  insertJeepney,
  listJeepneyRows,
  updateJeepneyRow,
} from './jeepney.repository';
import type { JeepneyCreateInput, JeepneyUpdateInput } from './jeepney.schemas';
import { randomUUID } from 'node:crypto';

export async function listJeepneys(): Promise<AdminJeepneyDto[]> {
  const rows = await listJeepneyRows();
  return rows.map(toAdminJeepneyDto);
}

export async function getJeepney(jeepneyId: string): Promise<AdminJeepneyDto> {
  const row = await findJeepneyRow(jeepneyId);
  if (!row) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');
  return toAdminJeepneyDto(row);
}

export async function createJeepney(input: JeepneyCreateInput): Promise<AdminJeepneyDto> {
  const plateNo = input.plateNo.toUpperCase();
  if (await findJeepneyByPlate(plateNo)) {
    throw conflict('A jeepney with this plate number already exists', 'PLATE_TAKEN');
  }
  if (input.routeId && !(await findRoute(input.routeId))) {
    throw badRequest('Route does not exist', 'INVALID_ROUTE');
  }

  const id = randomUUID();
  await insertJeepney({
    id,
    plateNo,
    bodyNo: input.bodyNo ?? null,
    model: input.model ?? null,
    capacity: input.capacity ?? 18,
    routeId: input.routeId ?? null,
    isActive: input.isActive ?? true,
  });

  return getJeepney(id);
}

export async function updateJeepney(
  jeepneyId: string,
  input: JeepneyUpdateInput,
): Promise<AdminJeepneyDto> {
  const row = await findJeepneyRow(jeepneyId);
  if (!row) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');

  if (input.plateNo) {
    const plateNo = input.plateNo.toUpperCase();
    const duplicate = await findJeepneyByPlate(plateNo);
    if (duplicate && duplicate.id !== jeepneyId) {
      throw conflict('A jeepney with this plate number already exists', 'PLATE_TAKEN');
    }
    input = { ...input, plateNo };
  }

  if (input.routeId !== undefined && input.routeId !== null) {
    if (!(await findRoute(input.routeId))) throw badRequest('Route does not exist', 'INVALID_ROUTE');
    if (row.driverStatus && row.driverStatus !== 'offline') {
      throw conflict('Ask the driver to go offline before changing the route', 'DRIVER_ON_DUTY');
    }
  }

  await updateJeepneyRow(jeepneyId, input);
  return getJeepney(jeepneyId);
}

export async function assignDriver(
  jeepneyId: string,
  driverId: string | null,
): Promise<AdminJeepneyDto> {
  const row = await findJeepneyRow(jeepneyId);
  if (!row) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');
  if (!row.jeepney.isActive) throw badRequest('Jeepney is disabled', 'JEEPNEY_INACTIVE');

  if (driverId) {
    const driverRow = await findDriverById(driverId);
    if (!driverRow) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
    if (driverRow.driver.status !== 'offline') {
      throw conflict('Driver must go offline before being reassigned', 'DRIVER_ON_DUTY');
    }
  }

  await assignDriverToJeepney(jeepneyId, driverId);
  return getJeepney(jeepneyId);
}

export async function disableJeepney(jeepneyId: string): Promise<AdminJeepneyDto> {
  const row = await findJeepneyRow(jeepneyId);
  if (!row) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');
  if (row.driverStatus && row.driverStatus !== 'offline') {
    throw conflict('Driver must go offline before disabling this jeepney', 'DRIVER_ON_DUTY');
  }

  await disableJeepneyRow(jeepneyId);
  return getJeepney(jeepneyId);
}
