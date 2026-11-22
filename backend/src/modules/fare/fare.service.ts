import { randomUUID } from 'node:crypto';
import { notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import * as fareRepository from './fare.repository';
import type { FareRuleCreateInput, FareRuleUpdateInput, FareCalculateInput } from './fare.schemas';

export async function listFareRules() {
  return fareRepository.listFareRules();
}

export async function createFareRule(input: FareRuleCreateInput) {
  const id = randomUUID();
  await fareRepository.insertFareRule({
    id,
    routeId: input.routeId,
    baseFare: String(input.baseFare),
    perStopFare: String(input.perStopFare ?? 0),
    studentDiscountPct: input.studentDiscountPct ?? 20,
    pwdDiscountPct: input.pwdDiscountPct ?? 20,
    seniorDiscountPct: input.seniorDiscountPct ?? 20,
    isActive: true,
  });
  logger.info({ id, routeId: input.routeId }, 'Fare rule created');
  return { id };
}

export async function updateFareRule(id: string, input: FareRuleUpdateInput) {
  const patch: Record<string, unknown> = {};
  if (input.baseFare !== undefined) patch.baseFare = String(input.baseFare);
  if (input.perStopFare !== undefined) patch.perStopFare = String(input.perStopFare);
  if (input.studentDiscountPct !== undefined) patch.studentDiscountPct = input.studentDiscountPct;
  if (input.pwdDiscountPct !== undefined) patch.pwdDiscountPct = input.pwdDiscountPct;
  if (input.seniorDiscountPct !== undefined) patch.seniorDiscountPct = input.seniorDiscountPct;
  if (input.isActive !== undefined) patch.isActive = input.isActive;
  if (input.routeId !== undefined) patch.routeId = input.routeId;
  await fareRepository.updateFareRule(id, patch as never);
  logger.info({ id }, 'Fare rule updated');
}

export async function deleteFareRule(id: string) {
  await fareRepository.deleteFareRule(id);
  logger.info({ id }, 'Fare rule deleted');
}

export async function calculateFare(input: FareCalculateInput) {
  const rule = await fareRepository.findFareRuleByRoute(input.routeId);
  if (!rule) throw notFound('No fare rule for this route', 'FARE_RULE_NOT_FOUND');

  const fromSeq = await fareRepository.getStopSequence(input.routeId, input.fromStopId);
  const toSeq = await fareRepository.getStopSequence(input.routeId, input.toStopId);
  if (fromSeq === null || toSeq === null) throw notFound('Stop not found on route', 'STOP_NOT_ON_ROUTE');

  const stopsCount = Math.abs(toSeq - fromSeq);
  const baseFare = Number(rule.baseFare);
  const perStopFare = Number(rule.perStopFare);
  const fare = baseFare + stopsCount * perStopFare;

  let discountPct = 0;
  if (input.passengerType === 'student') discountPct = rule.studentDiscountPct;
  else if (input.passengerType === 'pwd') discountPct = rule.pwdDiscountPct;
  else if (input.passengerType === 'senior') discountPct = rule.seniorDiscountPct;

  const discount = Math.round(fare * (discountPct / 100) * 100) / 100;
  const finalFare = Math.round((fare - discount) * 100) / 100;

  return {
    baseFare,
    stopsCount,
    perStopFare,
    subtotal: fare,
    discountPct,
    discount,
    total: finalFare,
    passengerType: input.passengerType,
  };
}
