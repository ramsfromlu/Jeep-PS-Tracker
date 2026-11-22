import { randomUUID } from 'node:crypto';
import { notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import * as repository from './lostfound.repository';
import type { LostFoundCreateInput, LostFoundUpdateInput } from './lostfound.schemas';

export async function create(reporterId: string, input: LostFoundCreateInput) {
  const id = randomUUID();
  await repository.insertLostFound({
    id,
    reporterId,
    description: input.description,
    routeId: input.routeId ?? null,
    jeepneyId: input.jeepneyId ?? null,
  });
  logger.info({ id, reporterId }, 'Lost item reported');
  const row = await repository.findLostFound(id);
  if (!row) throw notFound('Lost item not found', 'LOST_FOUND_NOT_FOUND');
  return repository.toLostFoundDto(row);
}

export async function listMine(reporterId: string) {
  const rows = await repository.listLostFound({ reporterId });
  return rows.map(repository.toLostFoundDto);
}

export async function listAll(status?: 'open' | 'claimed' | 'closed') {
  const rows = await repository.listLostFound({ status });
  return rows.map(repository.toLostFoundDto);
}

export async function update(id: string, input: LostFoundUpdateInput) {
  const existing = await repository.findLostFound(id);
  if (!existing) throw notFound('Lost item not found', 'LOST_FOUND_NOT_FOUND');
  await repository.updateLostFound(id, {
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.response !== undefined ? { response: input.response } : {}),
  });
  const row = await repository.findLostFound(id);
  if (!row) throw notFound('Lost item not found', 'LOST_FOUND_NOT_FOUND');
  return repository.toLostFoundDto(row);
}
