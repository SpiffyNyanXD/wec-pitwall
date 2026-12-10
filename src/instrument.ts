import * as Sentry from "@sentry/react";

let initialized = false;

export function initSentry() {
  if (!initialized) {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      environment: import.meta.env.MODE,

      sendDefaultPii: false,
      enableLogs: true,

      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],

      // Tracing
      tracesSampleRate: 1.0,
      tracePropagationTargets: ["localhost", /^https:\/\/wec-pitwall\.vercel\.app/],

      // Session Replay
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
    });
    initialized = true;
  }

  return {
    captureException: Sentry.captureException,
  };
}
