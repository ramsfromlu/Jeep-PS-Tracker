import { randomUUID } from 'node:crypto';
import { conflict, notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { db } from '../../db/client';
import { stops, stopAlerts } from '../../db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import * as routeRepository from '../routes/route.repository';
import { toStopDto, type StopDto } from '../routes/route.mapper';
import {
  findStop,
  insertStop,
  listStops,
  updateStopRow,
} from './stop.repository';
import type { StopCreateInput, StopUpdateInput } from './stop.schemas';

export async function getAll(options: {
  activeOnly?: boolean;
  query?: string;
}): Promise<StopDto[]> {
  const rows = await listStops(options);
  return rows.map((stop) => toStopDto(stop));
}

export async function createStop(input: StopCreateInput): Promise<StopDto> {
  const stop = await insertStop({
    id: randomUUID(),
    name: input.name,
    lat: input.lat,
    lng: input.lng,
    isActive: input.isActive ?? true,
  });
  return toStopDto(stop!);
}

export async function updateStop(stopId: string, input: StopUpdateInput): Promise<StopDto> {
  const existing = await findStop(stopId);
  if (!existing) throw notFound('Stop not found', 'STOP_NOT_FOUND');
  const stop = await updateStopRow(stopId, input);
  return toStopDto(stop!);
}

export async function disableStop(stopId: string): Promise<StopDto> {
  const existing = await findStop(stopId);
  if (!existing) throw notFound('Stop not found', 'STOP_NOT_FOUND');
  const stop = await updateStopRow(stopId, { isActive: false });
  return toStopDto(stop!);
}

export async function deleteStop(stopId: string, actorId: string): Promise<void> {
  const existing = await findStop(stopId);
  if (!existing) throw notFound('Stop not found', 'STOP_NOT_FOUND');

  const routesUsingStop = await routeRepository.findRoutesUsingStop(stopId);
  if (routesUsingStop.length > 0) {
    throw conflict(
      `This stop is used by: ${routesUsingStop.map((route) => route.name).join(', ')}. Remove it from those routes first, or use Disable instead.`,
      'STOP_IN_USE',
      { routes: routesUsingStop },
    );
  }

  await db.transaction(async (tx) => {
    await tx.delete(stopAlerts).where(eq(stopAlerts.stopId, stopId));
    await tx
      .update(stops)
      .set({ deletedAt: new Date(), isActive: false })
      .where(and(eq(stops.id, stopId), isNull(stops.deletedAt)));
  });

  logger.info({ actorId, stopId, stopName: existing.name }, 'Stop deleted');
}
