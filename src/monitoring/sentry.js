let initialized = false;

export async function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();
  if (!dsn || initialized) return;

  try {
    const Sentry = await import('@sentry/browser');
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: import.meta.env.PROD ? 0.1 : 1,
      beforeSend(event) {
        if (event.request?.headers?.Authorization) delete event.request.headers.Authorization;
        return event;
      },
    });
    initialized = true;
    window.__novastockSentry = Sentry;
  } catch (err) {
    console.warn('[sentry] init skipped', err.message);
  }
}

export function captureException(error, context) {
  const Sentry = window.__novastockSentry;
  if (Sentry?.captureException) {
    Sentry.captureException(error, context ? { extra: context } : undefined);
    return;
  }
  console.error('[error]', error, context);
}
