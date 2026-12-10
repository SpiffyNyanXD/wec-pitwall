import {
  addIntegration,
  browserTracingIntegration,
  captureException,
  init,
} from "@sentry/react";
import { getEnv } from "@/lib/env";
import type { DeferredErrorContext } from "@/lib/sentryLoader";

const env = getEnv();

init({
  dsn: env.VITE_SENTRY_DSN,
  environment: env.MODE,

  sendDefaultPii: false,
  enableLogs: true,

  integrations: [
    browserTracingIntegration(),
  ],

  // Tracing
  tracesSampleRate: 1.0,
  tracePropagationTargets: ["localhost", /^https:\/\/wec-pitwall\.vercel\.app/],

  // Session Replay (integration loaded lazily via loadSentryReplay)
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

let replayLoadPromise: Promise<void> | null = null;

export function loadSentryReplay(): Promise<void> {
  if (!replayLoadPromise) {
    replayLoadPromise = import("@/lib/sentryReplay")
      .then(({ createReplayIntegration }) => {
        addIntegration(createReplayIntegration());
      })
      .catch((err) => {
        replayLoadPromise = null;
        console.error("Failed to load Sentry Replay integration:", err);
      });
  }

  return replayLoadPromise;
}

export function captureDeferredException(error: unknown, context?: DeferredErrorContext): void {
  void loadSentryReplay();

  if (context?.componentStack) {
    captureException(error, {
      contexts: {
        react: {
          componentStack: context.componentStack,
        },
      },
    });
    return;
  }

  captureException(error);
}

if (typeof window !== "undefined") {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => {
      void loadSentryReplay();
    }, { timeout: 5000 });
  } else {
    window.setTimeout(() => {
      void loadSentryReplay();
    }, 0);
  }
}
