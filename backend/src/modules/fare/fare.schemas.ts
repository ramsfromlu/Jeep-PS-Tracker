import { z } from 'zod';

export const fareRuleCreateSchema = z.object({
  routeId: z.string().uuid(),
  baseFare: z.number().min(0).max(1000),
  perStopFare: z.number().min(0).max(100).default(0),
  studentDiscountPct: z.number().int().min(0).max(100).default(20),
  pwdDiscountPct: z.number().int().min(0).max(100).default(20),
  seniorDiscountPct: z.number().int().min(0).max(100).default(20),
});

export const fareRuleUpdateSchema = fareRuleCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const fareCalculateSchema = z.object({
  routeId: z.string().uuid(),
  fromStopId: z.string().uuid(),
  toStopId: z.string().uuid(),
  passengerType: z.enum(['regular', 'student', 'pwd', 'senior']).default('regular'),
});

export type FareRuleCreateInput = z.infer<typeof fareRuleCreateSchema>;
export type FareRuleUpdateInput = z.infer<typeof fareRuleUpdateSchema>;
export type FareCalculateInput = z.infer<typeof fareCalculateSchema>;
