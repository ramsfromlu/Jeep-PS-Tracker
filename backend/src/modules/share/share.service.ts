import { notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import * as shareRepository from './share.repository';
import type { ShareCreateInput } from './share.schemas';

export async function createShareLink(studentId: string, input: ShareCreateInput) {
  const result = await shareRepository.createShareLink({
    studentId,
    jeepneyId: input.jeepneyId,
    routeId: input.routeId,
    expiresInMinutes: input.expiresInMinutes,
  });
  logger.info({ studentId, ...result }, 'Share link created');
  return result;
}

export async function getSharedData(token: string) {
  const link = await shareRepository.findShareLink(token);
  if (!link) throw notFound('Share link not found or expired', 'SHARE_LINK_NOT_FOUND');
  if (!link.jeepneyId) return { link, data: null };
  const data = await shareRepository.getSharedJeepData(link.jeepneyId);
  return { link, data };
}

export async function revokeShareLink(studentId: string, id: string) {
  await shareRepository.revokeShareLink(studentId, id);
  logger.info({ studentId, id }, 'Share link revoked');
}

export async function listShareLinks(studentId: string) {
  return shareRepository.listStudentShareLinks(studentId);
}
