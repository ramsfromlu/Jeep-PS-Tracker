import { createApp } from '../app';

export interface RouteInfo {
  method: string;
  path: string;
}

export function extractRoutes(): RouteInfo[] {
  const app = createApp();
  const routes: RouteInfo[] = [];

  function extractMount(src: string): string {
    // src looks like: ^\\/auth\\/?(?=\\/|$)
    // Remove leading ^\\/
    let s = src;
    if (s.startsWith('^\\/')) s = s.slice(3);
    // Remove trailing \\/?(?=\\/|$) or \\/?
    const idx = s.indexOf('\\/?');
    if (idx !== -1) s = s.slice(0, idx);
    // Replace \/ with /
    s = s.replace(/\\\//g, '/');
    return s ? '/' + s : '';
  }

  function walk(stack: any[], prefix: string) {
    for (const layer of stack) {
      if (layer.route) {
        const methods = Object.keys(layer.route.methods).map((m: string) => m.toUpperCase());
        for (const method of methods) {
          routes.push({ method, path: prefix + layer.route.path });
        }
      } else if (layer.name === 'router' && layer.handle?.stack) {
        const mount = extractMount(layer.regexp?.source ?? '');
        walk(layer.handle.stack, prefix + mount);
      }
    }
  }

  const appRouter = (app as any)._router;
  if (appRouter?.stack) {
    walk(appRouter.stack, '');
  }

  // Deduplicate
  const seen = new Set<string>();
  return routes.filter(r => {
    const key = `${r.method} ${r.path}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}