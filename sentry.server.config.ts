import * as Sentry from '@sentry/nextjs';
import { SENTRY_DSN, SENTRY_ENVIRONMENT } from './src/lib/sentry-dsn';

Sentry.init({
  dsn: SENTRY_DSN,
  environment: SENTRY_ENVIRONMENT,
  // Errors only: keep the free plan's 5k errors/month for real problems.
  tracesSampleRate: 0,
  sendDefaultPii: false,
});
