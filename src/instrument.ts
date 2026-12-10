import * as Sentry from "@sentry/react";
import { getSentryEnv } from "@/lib/env";

function scheduleIdle(callback: () => void): void {
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => {
      callback();
    });
  } else {
    setTimeout(callback, 0);
  }
}

export function initSentry(): boolean {
  const { dsn, mode } = getSentryEnv();

  if (!dsn) {
    return false;
  }

  Sentry.init({
    dsn,
    environment: mode,

    sendDefaultPii: false,
    enableLogs: true,

    integrations: [Sentry.browserTracingIntegration()],

    // Tracing
    tracesSampleRate: 1.0,
    tracePropagationTargets: ["localhost", /^https:\/\/wec-pitwall\.vercel\.app/],

    // Session Replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });

  scheduleIdle(() => {
    void Sentry.lazyLoadIntegration("replayIntegration")
      .then((replayIntegration) => {
        Sentry.addIntegration(
          replayIntegration({
            maskAllText: true,
            blockAllMedia: true,
          })
        );
      })
      .catch(() => {
        // Replay integration failed to load (e.g. blocked or offline)
      });
  });

  return true;
}

initSentry();
