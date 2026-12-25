import * as Sentry from '@sentry/nextjs';

/**
 * Put who and where on every Sentry event so an admin failure is never mistaken
 * for a student one. Role only — no name, phone or email ever leaves the app.
 */
export function tagErrorScope(role: string | null, userId?: string | null) {
  try {
    // The isolation scope is per request on the server, so an admin error can never
    // inherit a student's tags (or the other way round) from another request.
    const scope = typeof Sentry.getIsolationScope === 'function' ? Sentry.getIsolationScope() : null;
    if (scope) {
      scope.setTag('app_role', role ?? 'guest');
      if (userId) scope.setUser({ id: userId });
    } else {
      Sentry.setTag('app_role', role ?? 'guest');
      if (userId) Sentry.setUser({ id: userId });
    }
  } catch {
    /* monitoring must never break a request */
  }
}

export function tagErrorPath(path: string | null | undefined) {
  try {
    if (!path) return;
    const area = path.startsWith('/admin') ? 'admin' : path.startsWith('/api') ? 'api' : 'app';
    const scope = typeof Sentry.getIsolationScope === 'function' ? Sentry.getIsolationScope() : null;
    if (scope) {
      scope.setTag('app_area', area);
      scope.setTag('app_path', path.split('?')[0].slice(0, 120));
    } else {
      Sentry.setTag('app_area', area);
      Sentry.setTag('app_path', path.split('?')[0].slice(0, 120));
    }
  } catch {
    /* ignore */
  }
}
