import { logger } from '../../lib/logger';
import * as ratingRepository from './rating.repository';
import type { RatingCreateInput, CrowdReportInput } from './rating.schemas';

export async function createRating(studentId: string, input: RatingCreateInput) {
  const id = await ratingRepository.createRating({
    driverId: input.driverId,
    studentId,
    tripId: input.tripId,
    rating: input.rating,
    comment: input.comment,
  });
  logger.info({ studentId, driverId: input.driverId, rating: input.rating }, 'Driver rated');
  return { id };
}

export async function getDriverRating(driverId: string) {
  return ratingRepository.getDriverRatingSummary(driverId);
}

export async function createCrowdReport(reporterId: string, input: CrowdReportInput) {
  const id = await ratingRepository.createCrowdReport({
    jeepneyId: input.jeepneyId,
    reporterId,
    level: input.level,
  });
  logger.info({ reporterId, jeepneyId: input.jeepneyId, level: input.level }, 'Crowd report submitted');
  return { id };
}

export async function getCrowdLevel(jeepneyId: string) {
  return ratingRepository.getCrowdLevel(jeepneyId);
}
