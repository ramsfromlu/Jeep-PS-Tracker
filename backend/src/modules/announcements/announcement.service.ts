import { randomUUID } from 'node:crypto';
import { notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import * as announcementRepository from './announcement.repository';
import type { AnnouncementCreateInput, AnnouncementUpdateInput } from './announcement.schemas';

export async function listActive(userId?: string) {
  const rows = await announcementRepository.listActive();
  const readIds = userId ? await announcementRepository.getReadIds(userId) : new Set<string>();
  return rows.map((row) => ({
    id: row.announcement.id,
    title: row.announcement.title,
    message: row.announcement.message,
    severity: row.announcement.severity,
    routeId: row.announcement.routeId,
    routeName: row.route?.name ?? null,
    startsAt: row.announcement.startsAt,
    endsAt: row.announcement.endsAt,
    isRead: readIds.has(row.announcement.id),
    createdAt: row.announcement.createdAt,
  }));
}

export async function listAll() {
  const rows = await announcementRepository.listAll();
  return rows.map((row) => ({
    id: row.announcement.id,
    title: row.announcement.title,
    message: row.announcement.message,
    severity: row.announcement.severity,
    routeId: row.announcement.routeId,
    routeName: row.route?.name ?? null,
    startsAt: row.announcement.startsAt,
    endsAt: row.announcement.endsAt,
    isActive: row.announcement.isActive,
    createdAt: row.announcement.createdAt,
  }));
}

export async function create(input: AnnouncementCreateInput) {
  const id = randomUUID();
  const now = new Date();
  await announcementRepository.insertAnnouncement({
    id,
    title: input.title,
    message: input.message,
    severity: input.severity ?? 'info',
    routeId: input.routeId ?? null,
    startsAt: input.startsAt ? new Date(input.startsAt) : now,
    endsAt: input.endsAt ? new Date(input.endsAt) : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    isActive: true,
  });
  logger.info({ id, title: input.title }, 'Announcement created');
  return announcementRepository.findAnnouncement(id);
}

export async function update(id: string, input: AnnouncementUpdateInput) {
  const existing = await announcementRepository.findAnnouncement(id);
  if (!existing) throw notFound('Announcement not found', 'ANNOUNCEMENT_NOT_FOUND');
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.message !== undefined) patch.message = input.message;
  if (input.severity !== undefined) patch.severity = input.severity;
  if (input.routeId !== undefined) patch.routeId = input.routeId;
  if (input.startsAt !== undefined) patch.startsAt = new Date(input.startsAt);
  if (input.endsAt !== undefined) patch.endsAt = new Date(input.endsAt);
  if (input.isActive !== undefined) patch.isActive = input.isActive;
  await announcementRepository.updateAnnouncement(id, patch as never);
  logger.info({ id }, 'Announcement updated');
  return announcementRepository.findAnnouncement(id);
}

export async function remove(id: string) {
  const existing = await announcementRepository.findAnnouncement(id);
  if (!existing) throw notFound('Announcement not found', 'ANNOUNCEMENT_NOT_FOUND');
  await announcementRepository.deleteAnnouncement(id);
  logger.info({ id }, 'Announcement deleted');
}

export async function markRead(id: string, userId: string) {
  await announcementRepository.markRead(id, userId);
}
