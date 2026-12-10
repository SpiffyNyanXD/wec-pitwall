import { useEffect } from "react";
import * as Sentry from "@sentry/react";
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import {
  applyTelemetryScopeTags,
  applyTelemetryTransactionContext,
  getTracesSampleRate,
  startAppLcpObserver,
} from "@/lib/telemetry";

startAppLcpObserver();

const sentryDsn = import.meta.env.VITE_SENTRY_DSN?.trim();

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.MODE,

    sendDefaultPii: false,
    enableLogs: true,

    integrations: [
      Sentry.reactRouterV7BrowserTracingIntegration({
        useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true,
      }),
    ],

    // Tracing
    tracesSampleRate: getTracesSampleRate(import.meta.env.MODE),
    tracePropagationTargets: ["localhost", /^https:\/\/wec-pitwall\.vercel\.app/],

    // Session Replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,

    beforeSendTransaction(event) {
      return applyTelemetryTransactionContext(event);
    },
  });

  applyTelemetryScopeTags();
}
