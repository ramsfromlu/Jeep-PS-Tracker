import { z } from 'zod';

export const driverIdParamSchema = z.object({ driverId: z.string().uuid() });

export const driverDutySchema = z.object({
  status: z.enum(['on_route', 'full', 'on_break', 'offline']),
  jeepneyId: z.string().uuid().optional(),
  seatAvailability: z.number().int().min(0).max(80).nullable().optional(),
});

export const driverProfileSchema = z.object({
  licenseNo: z.string().trim().min(3).max(64).optional(),
  seatAvailability: z.number().int().min(0).max(80).nullable().optional(),
});

export const driverTripsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export const driverSummaryQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .optional(),
});

export type DriverDutyInput = z.infer<typeof driverDutySchema>;
export type DriverProfileInput = z.infer<typeof driverProfileSchema>;
