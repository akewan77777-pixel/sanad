/**
 * Sentry DSN for the سند project (org k1-dt, project kewex).
 * A DSN is a public identifier, not a secret: it ships inside the client bundle by design.
 * An env var overrides it when one is set on the deployment.
 */
export const SENTRY_DSN =
  process.env.NEXT_PUBLIC_SENTRY_DSN ??
  'https://28d15f98fac2339094d24cecb394f4d3@o4511810141552640.ingest.de.sentry.io/4512638719950928';

export const SENTRY_ENVIRONMENT = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development';
