export interface SentryReporter {
  captureException: (
    exception: unknown,
    hint?: { contexts?: { react?: { componentStack?: string } } },
  ) => unknown;
}

interface BufferedError {
  error: Error;
  componentStack?: string;
}

let reporter: SentryReporter | null = null;
let pendingErrors: BufferedError[] = [];
let loaderFn: (() => Promise<SentryReporter>) | null = null;
let loadPromise: Promise<void> | null = null;

function forwardError(activeReporter: SentryReporter, item: BufferedError) {
  const hint = item.componentStack
    ? { contexts: { react: { componentStack: item.componentStack } } }
    : undefined;
  activeReporter.captureException(item.error, hint);
}

function flushBufferedErrors(activeReporter: SentryReporter) {
  if (pendingErrors.length === 0) return;
  const queued = pendingErrors;
  pendingErrors = [];
  for (const item of queued) {
    forwardError(activeReporter, item);
  }
}

function startSentryLoad(): Promise<void> {
  if (reporter) return Promise.resolve();
  if (loadPromise) return loadPromise;
  if (!loaderFn) return Promise.resolve();

  const currentLoader = loaderFn;
  loadPromise = currentLoader()
    .then((loadedReporter) => {
      reporter = loadedReporter;
      flushBufferedErrors(loadedReporter);
    })
    .catch(() => {
      // Sentry failed to load (e.g. blocked by ad blocker or network failure).
    });

  return loadPromise;
}

export function reportErrorToSentry(
  error: Error,
  errorInfo?: { componentStack?: string | null },
) {
  const item: BufferedError = {
    error,
    componentStack: errorInfo?.componentStack ?? undefined,
  };

  if (reporter) {
    forwardError(reporter, item);
    return;
  }

  pendingErrors.push(item);

  if (loaderFn && !loadPromise) {
    void startSentryLoad();
  }
}

export function scheduleSentryInit(loader: () => Promise<SentryReporter>) {
  loaderFn = loader;

  if (reporter) return;

  if (pendingErrors.length > 0) {
    void startSentryLoad();
    return;
  }

  const run = () => {
    void startSentryLoad();
  };

  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 2000 });
  } else {
    setTimeout(run, 0);
  }
}

export function resetDeferredSentryForTests() {
  reporter = null;
  pendingErrors = [];
  loaderFn = null;
  loadPromise = null;
}
