import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/** Express 4 does not forward rejected promises; every async handler is wrapped. */
export const asyncHandler =
  (handler: AsyncRoute): RequestHandler =>
  (req, res, next) => {
    handler(req, res, next).catch(next);
  };

export function sendData<T>(res: Response, data: T, statusCode = 200): void {
  res.status(statusCode).json({ data });
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export function sendPaginated<T>(
  res: Response,
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): void {
  sendData(res, { items, page, pageSize, total });
}

export function parsePagination(
  query: { page?: unknown; pageSize?: unknown },
  defaults: { pageSize?: number; maxPageSize?: number } = {},
): { page: number; pageSize: number; offset: number } {
  const maxPageSize = defaults.maxPageSize ?? 100;
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const pageSize = Math.min(
    maxPageSize,
    Math.max(1, Math.floor(Number(query.pageSize) || defaults.pageSize || 20)),
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function getStringParam(req: Request, name: string): string {
  const value = req.params[name];
  if (!value) throw new Error(`Missing route parameter ${name}`);
  return value;
}
