import { randomUUID } from 'node:crypto';
import { notFound } from '../../lib/errors';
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
