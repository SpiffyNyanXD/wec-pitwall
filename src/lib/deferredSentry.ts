import type { ErrorInfo } from "react";

export interface SentryCaptureContext {
  contexts?: {
    react?: {
      componentStack?: string;
    };
  };
}

export interface SentryClientLike {
  captureException: (error: unknown, captureContext?: SentryCaptureContext) => unknown;
}

export type SentryLoader = () => Promise<SentryClientLike>;

interface QueuedError {
  error: Error;
  errorInfo?: ErrorInfo;
}

const MAX_QUEUED_ERRORS = 50;

const defaultSentryLoader: SentryLoader = async () => {
  await import("@/instrument");
  return await import("@sentry/react");
};

let activeLoader: SentryLoader = defaultSentryLoader;
let sentryClient: SentryClientLike | null = null;
let loadPromise: Promise<SentryClientLike | null> | null = null;
let scheduled = false;
const pendingErrors: QueuedError[] = [];

function captureWithSentry(
  client: SentryClientLike,
  error: Error,
  errorInfo?: ErrorInfo
): void {
  const componentStack = errorInfo?.componentStack;
  if (componentStack) {
    client.captureException(error, {
      contexts: {
        react: {
          componentStack,
        },
      },
    });
  } else {
    client.captureException(error);
  }
}

function flushPendingErrors(client: SentryClientLike): void {
  if (pendingErrors.length === 0) return;
  const queued = pendingErrors.splice(0, pendingErrors.length);
  for (const { error, errorInfo } of queued) {
    captureWithSentry(client, error, errorInfo);
  }
}

export function loadSentry(loader: SentryLoader = activeLoader): Promise<SentryClientLike | null> {
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = loader()
    .then((client) => {
      sentryClient = client;
      flushPendingErrors(client);
      return client;
    })
    .catch((err) => {
      console.error("Failed to initialize deferred Sentry:", err);
      pendingErrors.length = 0;
      return null;
    });

  return loadPromise;
}

export function scheduleSentryInit(loader: SentryLoader = activeLoader): void {
  if (scheduled || loadPromise) {
    return;
  }
  scheduled = true;

  const runInit = () => {
    void loadSentry(loader);
  };

  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(runInit, { timeout: 2000 });
  } else {
    setTimeout(runInit, 0);
  }
}

export function reportErrorToSentry(error: Error, errorInfo?: ErrorInfo): void {
  if (sentryClient) {
    captureWithSentry(sentryClient, error, errorInfo);
    return;
  }

  if (pendingErrors.length < MAX_QUEUED_ERRORS) {
    pendingErrors.push({ error, errorInfo });
  }

  if (scheduled && !loadPromise) {
    void loadSentry(activeLoader);
  }
}

export function setSentryLoaderForTests(loader: SentryLoader): void {
  activeLoader = loader;
}

export function resetDeferredSentryForTests(): void {
  activeLoader = defaultSentryLoader;
  sentryClient = null;
  loadPromise = null;
  scheduled = false;
  pendingErrors.length = 0;
}
