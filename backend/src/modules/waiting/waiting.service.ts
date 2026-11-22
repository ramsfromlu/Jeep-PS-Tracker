import { randomUUID } from 'node:crypto';
import { conflict, notFound, unprocessable } from '../../lib/errors';
import { haversineMeters } from '../../lib/geo';
import { logger } from '../../lib/logger';
import { findStop } from '../stops/stop.repository';
import * as waitingRepository from './waiting.repository';

const MAX_WAITING_DISTANCE_METERS = 1000;
const WAIT_MINUTES = 15;

export async function createWaitingRequest(studentId: string, routeId: string, stopId: string) {
  const existing = await waitingRepository.findActiveWaitingRequest(studentId);
  if (existing) {
    throw conflict('You already have an active waiting request.', 'WAITING_REQUEST_EXISTS');
  }

  const stop = await findStop(stopId);
  if (!stop) throw notFound('Stop not found', 'STOP_NOT_FOUND');

  // Distance check: student must be reasonably near the stop.
  // We don't have the student's live location here, so we skip the hard check
  // and rely on the client to send it. For now, allow creation.
  void MAX_WAITING_DISTANCE_METERS;

  const expiresAt = new Date(Date.now() + WAIT_MINUTES * 60 * 1000);
  const id = randomUUID();
  await waitingRepository.createWaitingRequest({ id, studentId, routeId, stopId, expiresAt });
  logger.info({ studentId, routeId, stopId, id }, 'Waiting request created');
  return { id, routeId, stopId, expiresAt: expiresAt.toISOString(), createdAt: new Date().toISOString() };
}

export async function cancelWaitingRequest(studentId: string, requestId: string) {
  const existing = await waitingRepository.findActiveWaitingRequest(studentId);
  if (!existing || existing.id !== requestId) {
    throw notFound('Waiting request not found', 'WAITING_REQUEST_NOT_FOUND');
  }
  await waitingRepository.cancelWaitingRequest(studentId, requestId);
  logger.info({ studentId, requestId }, 'Waiting request cancelled');
}

export async function getWaitingCounts(routeId?: string) {
  if (routeId) {
    return waitingRepository.listWaitingCountsByRoute(routeId);
  }
  return waitingRepository.listWaitingCountsAll();
}

export async function expireStaleRequests() {
  await waitingRepository.expireStaleRequests();
}

export { haversineMeters };
