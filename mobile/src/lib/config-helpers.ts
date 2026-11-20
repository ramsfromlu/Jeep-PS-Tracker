export function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function stripApiSuffix(value: string): string {
  return trimTrailingSlash(value)
    .replace(/\/api\/v1$/, '')
    .replace(/\/api$/, '');
}

export function resolveApiBase(
  explicit: string | null | undefined,
  hostUri: string | null | undefined,
  platform: string,
): string {
  const configured = explicit?.trim();
  if (configured) {
    const base = trimTrailingSlash(configured);
    return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
  }

  const host = hostUri?.split(':')[0]?.trim();
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:4000/api/v1`;
  }

  if (platform === 'android') return 'http://10.0.2.2:4000/api/v1';
  return 'http://localhost:4000/api/v1';
}

export function socketUrlFromApi(apiBase: string): string {
  return stripApiSuffix(apiBase);
}


