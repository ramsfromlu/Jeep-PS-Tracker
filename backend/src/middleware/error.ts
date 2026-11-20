import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { isAppError } from '../lib/errors';
import { logger } from '../lib/logger';

interface MysqlError {
  code?: string;
  errno?: number;
  message?: string;
}

function asMysqlError(error: unknown): MysqlError | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return error as MysqlError;
  }
  return null;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next({
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `No route for ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId ?? 'unknown';

  if (error instanceof ZodError) {
    res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: {
          fields: error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        requestId,
      },
    });
    return;
  }

  if (isAppError(error)) {
    if (error.statusCode >= 500) {
      logger.error({ err: error, requestId }, error.message);
    } else {
      logger.warn({ code: error.code, requestId }, error.message);
    }
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
        requestId,
      },
    });
    return;
  }

  const mysqlError = asMysqlError(error);
  if (mysqlError?.code === 'ER_DUP_ENTRY') {
    res.status(409).json({
      error: {
        code: 'DUPLICATE',
        message: 'That record already exists',
        requestId,
      },
    });
    return;
  }

  if (mysqlError?.code === 'ER_ROW_IS_REFERENCED_2') {
    res.status(409).json({
      error: {
        code: 'IN_USE',
        message: 'This record is still referenced by other data',
        requestId,
      },
    });
    return;
  }

  const bodyError = error as { statusCode?: number; code?: string; message?: string };
  if (bodyError?.statusCode === 404) {
    res.status(404).json({
      error: { code: bodyError.code ?? 'NOT_FOUND', message: bodyError.message, requestId },
    });
    return;
  }

  if (bodyError?.code === 'entity.too.large') {
    res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large', requestId },
    });
    return;
  }

  logger.error({ err: error, requestId, path: req.originalUrl }, 'Unhandled request error');
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side',
      requestId,
    },
  });
}
