import { ApiError } from './api';
import type { TranslationKey } from '../i18n/translations';

const codeKeys: Record<string, TranslationKey> = {
  INVALID_CREDENTIALS: 'errors.invalidCredentials',
  EMAIL_TAKEN: 'errors.emailTaken',
  DRIVER_NOT_APPROVED: 'errors.notApproved',
  JEEPNEY_REQUIRED: 'errors.noJeepney',
  JEEPNEY_INACTIVE: 'errors.jeepneyInactive',
  ROUTE_REQUIRED: 'errors.routeRequired',
  DRIVER_OFF_DUTY: 'errors.driverOffDuty',
  TOO_MANY_REQUESTS: 'errors.tooMany',
  ACCOUNT_INACTIVE: 'errors.accountInactive',
  NETWORK_ERROR: 'errors.network',
  VALIDATION_ERROR: 'errors.validation',
  UNAUTHORIZED: 'errors.sessionExpired',
  INVALID_REFRESH_TOKEN: 'errors.sessionExpired',
};

export function errorKey(error: unknown): TranslationKey {
  if (error instanceof ApiError) {
    return codeKeys[error.code] ?? 'errors.generic';
  }
  return 'errors.generic';
}

export function errorDetail(error: unknown): string | null {
  if (error instanceof ApiError) {
    const details = error.details;
    if (Array.isArray(details) && details.length > 0) {
      const first = details[0] as { message?: unknown; path?: unknown };
      if (typeof first?.message === 'string') return first.message;
    }
    if (error.status === 0) return null;
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return null;
}


