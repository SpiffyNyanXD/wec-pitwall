export interface DeferredErrorContext {
  componentStack?: string | null;
}

interface QueuedError {
  error: unknown;
  context?: DeferredErrorContext;
}

interface SentryInstrumentModule {
  captureDeferredException: (error: unknown, context?: DeferredErrorContext) => void;
  loadSentryReplay: () => Promise<void>;
}

let sentryModule: SentryInstrumentModule | null = null;
let sentryLoadPromise: Promise<SentryInstrumentModule | null> | null = null;
let scheduledHandle: number | null = null;
let scheduledWithIdleCallback = false;
let earlyHandlersAttached = false;
const queuedErrors: QueuedError[] = [];

function cancelScheduledSentryLoad() {
  if (scheduledHandle === null || typeof window === "undefined") {
    return;
  }

  if (scheduledWithIdleCallback && typeof window.cancelIdleCallback === "function") {
    window.cancelIdleCallback(scheduledHandle);
  } else {
    window.clearTimeout(scheduledHandle);
  }

  scheduledHandle = null;
  scheduledWithIdleCallback = false;
}

function handleWindowError(event: ErrorEvent) {
  const err = event.error ?? new Error(event.message || "Unhandled window error");
  reportEarlyError(err);
}

function handleUnhandledRejection(event: PromiseRejectionEvent) {
  reportEarlyError(event.reason);
}

function detachEarlyErrorHandlers() {
  if (!earlyHandlersAttached || typeof window === "undefined") {
    return;
  }

  window.removeEventListener("error", handleWindowError);
  window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  earlyHandlersAttached = false;
}

export function attachEarlyErrorHandlers() {
  if (earlyHandlersAttached || sentryModule || typeof window === "undefined") {
    return;
  }

  window.addEventListener("error", handleWindowError);
  window.addEventListener("unhandledrejection", handleUnhandledRejection);
  earlyHandlersAttached = true;
}

function flushQueuedErrors(mod: SentryInstrumentModule) {
  if (queuedErrors.length === 0) {
    return;
  }

  const pending = queuedErrors.splice(0, queuedErrors.length);
  for (const item of pending) {
    mod.captureDeferredException(item.error, item.context);
  }
}

export function loadSentry(options?: { immediateReplay?: boolean }): Promise<SentryInstrumentModule | null> {
  cancelScheduledSentryLoad();

  if (sentryModule) {
    if (options?.immediateReplay) {
      void sentryModule.loadSentryReplay();
    }
    flushQueuedErrors(sentryModule);
    return Promise.resolve(sentryModule);
  }

  if (!sentryLoadPromise) {
    sentryLoadPromise = import("@/instrument")
      .then((mod) => {
        sentryModule = mod;
        detachEarlyErrorHandlers();
        if (options?.immediateReplay) {
          void mod.loadSentryReplay();
        }
        flushQueuedErrors(mod);
        return mod;
      })
      .catch((err) => {
        sentryLoadPromise = null;
        console.error("Failed to load Sentry instrumentation:", err);
        return null;
      });
  } else if (options?.immediateReplay) {
    void sentryLoadPromise.then((mod) => {
      if (mod) {
        void mod.loadSentryReplay();
      }
    });
  }

  return sentryLoadPromise;
}

export function scheduleSentryLoad() {
  if (sentryModule || sentryLoadPromise || scheduledHandle !== null || typeof window === "undefined") {
    return;
  }

  const trigger = () => {
    scheduledHandle = null;
    scheduledWithIdleCallback = false;
    void loadSentry();
  };

  if (typeof window.requestIdleCallback === "function") {
    scheduledWithIdleCallback = true;
    scheduledHandle = window.requestIdleCallback(trigger, { timeout: 2000 });
  } else {
    scheduledWithIdleCallback = false;
    scheduledHandle = window.setTimeout(trigger, 0);
  }
}

export function reportEarlyError(error: unknown, context?: DeferredErrorContext) {
  if (sentryModule) {
    sentryModule.captureDeferredException(error, context);
    return;
  }

  queuedErrors.push({ error, context });
  void loadSentry({ immediateReplay: true });
}

export function __resetSentryLoaderForTests() {
  cancelScheduledSentryLoad();
  detachEarlyErrorHandlers();
  sentryModule = null;
  sentryLoadPromise = null;
  queuedErrors.length = 0;
}
