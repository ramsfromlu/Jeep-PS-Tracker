import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { AppError } from '../lib/errors';

type RequestPart = 'body' | 'query' | 'params';

export const validate =
  (schema: ZodType, part: RequestPart = 'body') =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(
        new AppError(422, 'VALIDATION_ERROR', 'Invalid input', {
          fields: result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        }),
      );
      return;
    }

    // Express 4 request properties are writable. Cast keeps strict typing without `any`.
    (req as unknown as Record<RequestPart, unknown>)[part] = result.data;
    next();
  };

export function zodErrorToAppError(error: ZodError): AppError {
  return new AppError(422, 'VALIDATION_ERROR', 'Invalid input', {
    fields: error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  });
}
