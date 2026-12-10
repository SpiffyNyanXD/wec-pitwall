import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import BootErrorBoundary from "@/components/BootErrorBoundary";
import {
  loadSentry,
  resetDeferredSentryForTests,
  scheduleSentryInit,
  setSentryLoaderForTests,
  type SentryClientLike,
} from "@/lib/deferredSentry";

jest.mock("@/components/ErrorFallback", () => ({
  __esModule: true,
  default: ({ error }: { error?: Error | null }) => (
    <div data-testid="error-fallback">
      <h1>Pit Lane Closed</h1>
      <span data-testid="error-message">{error?.message ?? ""}</span>
    </div>
  ),
}));

const ThrowingComponent = ({ error }: { error: Error }) => {
  throw error;
};

describe("BootErrorBoundary and deferred Sentry initialization", () => {
  let consoleErrorSpy: jest.SpyInstance;
  const originalRequestIdleCallback = window.requestIdleCallback;

  beforeEach(() => {
    resetDeferredSentryForTests();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    Object.defineProperty(window, "requestIdleCallback", {
      configurable: true,
      writable: true,
      value: originalRequestIdleCallback,
    });
    jest.useRealTimers();
  });

  it("renders children normally when no render error occurs", () => {
    render(
      <BootErrorBoundary>
        <div>Pitwall Ready</div>
      </BootErrorBoundary>
    );

    expect(screen.getByText("Pitwall Ready")).toBeInTheDocument();
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });

  it("renders ErrorFallback and forwards queued errors once deferred Sentry finishes loading", async () => {
    const captureException = jest.fn();
    let resolveSentry!: (client: SentryClientLike) => void;
    const deferredLoader = jest.fn(
      () =>
        new Promise<SentryClientLike>((resolve) => {
          resolveSentry = resolve;
        })
    );
    setSentryLoaderForTests(deferredLoader);

    const crashError = new Error("Telemetry render crash");

    render(
      <BootErrorBoundary>
        <ThrowingComponent error={crashError} />
      </BootErrorBoundary>
    );

    expect(screen.getByTestId("error-fallback")).toBeInTheDocument();
    expect(screen.getByText("Pit Lane Closed")).toBeInTheDocument();
    expect(screen.getByTestId("error-message")).toHaveTextContent("Telemetry render crash");
    expect(captureException).not.toHaveBeenCalled();

    const loadPromise = loadSentry();
    resolveSentry({ captureException });
    await loadPromise;

    expect(deferredLoader).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledWith(
      crashError,
      expect.objectContaining({
        contexts: expect.objectContaining({
          react: expect.objectContaining({
            componentStack: expect.any(String),
          }),
        }),
      })
    );
  });

  it("forwards errors immediately when Sentry is already initialized", async () => {
    const captureException = jest.fn();
    const loader = jest.fn().mockResolvedValue({ captureException });
    await loadSentry(loader);

    const lateError = new Error("Post-init render failure");

    render(
      <BootErrorBoundary>
        <ThrowingComponent error={lateError} />
      </BootErrorBoundary>
    );

    expect(screen.getByTestId("error-fallback")).toBeInTheDocument();
    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledWith(
      lateError,
      expect.objectContaining({
        contexts: expect.objectContaining({
          react: expect.objectContaining({
            componentStack: expect.any(String),
          }),
        }),
      })
    );
  });

  it("schedules deferred Sentry load via requestIdleCallback when available", async () => {
    const captureException = jest.fn();
    const loader = jest.fn().mockResolvedValue({ captureException });
    const idleCallbacks: IdleRequestCallback[] = [];

    Object.defineProperty(window, "requestIdleCallback", {
      configurable: true,
      writable: true,
      value: jest.fn((cb: IdleRequestCallback) => {
        idleCallbacks.push(cb);
        return 1;
      }),
    });

    scheduleSentryInit(loader);
    scheduleSentryInit(loader); // idempotent

    expect(window.requestIdleCallback).toHaveBeenCalledTimes(1);
    expect(loader).not.toHaveBeenCalled();

    idleCallbacks[0]({ didTimeout: false, timeRemaining: () => 50 });

    await waitFor(() => {
      expect(loader).toHaveBeenCalledTimes(1);
    });
  });

  it("falls back to setTimeout when requestIdleCallback is unavailable", async () => {
    jest.useFakeTimers();
    const captureException = jest.fn();
    const loader = jest.fn().mockResolvedValue({ captureException });

    Object.defineProperty(window, "requestIdleCallback", {
      configurable: true,
      writable: true,
      value: undefined,
    });

    scheduleSentryInit(loader);
    expect(loader).not.toHaveBeenCalled();

    jest.runAllTimers();
    await Promise.resolve();

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("handles deferred Sentry load failure gracefully without throwing", async () => {
    const failingLoader = jest.fn().mockRejectedValue(new Error("Chunk load failed"));
    const result = await loadSentry(failingLoader);

    expect(result).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Failed to initialize deferred Sentry:",
      expect.any(Error)
    );
  });
});
