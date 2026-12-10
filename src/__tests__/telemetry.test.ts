import { renderHook, waitFor } from "@testing-library/react";
import { useCookieConsent } from "@/hooks/useCookieConsent";

const mockPostHogClient = {
  init: jest.fn(),
  capture: jest.fn(),
  opt_in_capturing: jest.fn(),
  opt_out_capturing: jest.fn(),
};

const mockPostHogFactory = jest.fn(() => ({
  __esModule: true,
  default: mockPostHogClient,
}));

const mockBrowserTracingIntegration = jest.fn(() => ({ name: "BrowserTracing" }));
const mockReplayIntegrationFactory = jest.fn((options: Record<string, unknown>) => ({
  name: "Replay",
  options,
}));
const mockSentry = {
  init: jest.fn(),
  browserTracingIntegration: mockBrowserTracingIntegration,
  lazyLoadIntegration: jest.fn(async () => mockReplayIntegrationFactory),
  addIntegration: jest.fn(),
};

const mockGetPostHogEnv = jest.fn(() => ({
  token: "",
  host: "https://eu.i.posthog.com",
  isDev: false,
}));

const mockGetSentryEnv = jest.fn(() => ({
  dsn: "",
  mode: "production",
}));

jest.mock("posthog-js", () => mockPostHogFactory());
jest.mock("@sentry/react", () => mockSentry);
jest.mock("@/lib/env", () => ({
  getPostHogEnv: () => mockGetPostHogEnv(),
  getSentryEnv: () => mockGetSentryEnv(),
}));

describe("PostHog lazy facade", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetPostHogEnv.mockReturnValue({
      token: "",
      host: "https://eu.i.posthog.com",
      isDev: false,
    });
  });

  it("skips dynamic import when PostHog token is missing", async () => {
    await jest.isolateModulesAsync(async () => {
      const { optInCapturing, capture } = await import("@/lib/posthog");

      await optInCapturing();
      capture("$pageview");

      expect(mockPostHogFactory).not.toHaveBeenCalled();
      expect(mockPostHogClient.init).not.toHaveBeenCalled();
      expect(mockPostHogClient.capture).not.toHaveBeenCalled();
    });
  });

  it("skips dynamic import when consent is default or rejected", async () => {
    mockGetPostHogEnv.mockReturnValue({
      token: "phc_test_token",
      host: "https://eu.i.posthog.com",
      isDev: false,
    });

    await jest.isolateModulesAsync(async () => {
      const { capture, optOutCapturing } = await import("@/lib/posthog");

      capture("$pageview");
      optOutCapturing();
      capture("$pageview");

      expect(mockPostHogFactory).not.toHaveBeenCalled();
      expect(mockPostHogClient.init).not.toHaveBeenCalled();
      expect(mockPostHogClient.opt_out_capturing).not.toHaveBeenCalled();
    });
  });

  it("loads and initializes posthog-js once when consented and captures subsequent pageviews", async () => {
    mockGetPostHogEnv.mockReturnValue({
      token: "phc_test_token",
      host: "https://eu.i.posthog.com",
      isDev: false,
    });

    await jest.isolateModulesAsync(async () => {
      const { optInCapturing, capture, optOutCapturing } = await import("@/lib/posthog");

      await Promise.all([optInCapturing(), optInCapturing()]);
      await optInCapturing();

      expect(mockPostHogFactory).toHaveBeenCalledTimes(1);
      expect(mockPostHogClient.init).toHaveBeenCalledTimes(1);
      expect(mockPostHogClient.init).toHaveBeenCalledWith(
        "phc_test_token",
        expect.objectContaining({
          api_host: "https://eu.i.posthog.com",
          person_profiles: "identified_only",
          capture_pageview: false,
          opt_out_capturing_by_default: true,
          capture_pageleave: true,
        })
      );
      expect(mockPostHogClient.opt_in_capturing).toHaveBeenCalled();

      capture("$pageview");
      expect(mockPostHogClient.capture).toHaveBeenCalledWith("$pageview", undefined);

      optOutCapturing();
      expect(mockPostHogClient.opt_out_capturing).toHaveBeenCalledTimes(1);

      mockPostHogClient.capture.mockClear();
      capture("$pageview");
      expect(mockPostHogClient.capture).not.toHaveBeenCalled();
    });
  });
});

describe("useCookieConsent PostHog integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockGetPostHogEnv.mockReturnValue({
      token: "phc_test_token",
      host: "https://eu.i.posthog.com",
      isDev: false,
    });
  });

  it("does not load PostHog when localStorage holds stored rejected consent", async () => {
    localStorage.setItem(
      "wec_cookie_consent",
      JSON.stringify({ status: "rejected", version: "1", timestamp: Date.now() })
    );

    const { result } = renderHook(() => useCookieConsent());

    await waitFor(() => {
      expect(result.current.consent).toBe("rejected");
    });

    expect(mockPostHogFactory).not.toHaveBeenCalled();
    expect(mockPostHogClient.init).not.toHaveBeenCalled();
  });

  it("triggers lazy PostHog opt-in when localStorage holds stored accepted consent", async () => {
    localStorage.setItem(
      "wec_cookie_consent",
      JSON.stringify({ status: "accepted", version: "1", timestamp: Date.now() })
    );

    const { result } = renderHook(() => useCookieConsent());

    await waitFor(() => {
      expect(result.current.consent).toBe("accepted");
      expect(mockPostHogClient.init).toHaveBeenCalledTimes(1);
      expect(mockPostHogClient.opt_in_capturing).toHaveBeenCalledTimes(1);
    });
  });
});

describe("Sentry env guard and lazy Replay loading", () => {
  const originalRequestIdleCallback = window.requestIdleCallback;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSentryEnv.mockReturnValue({
      dsn: "",
      mode: "production",
    });
  });

  afterEach(() => {
    window.requestIdleCallback = originalRequestIdleCallback;
  });

  it("skips Sentry initialization when VITE_SENTRY_DSN is unset", async () => {
    await jest.isolateModulesAsync(async () => {
      const { initSentry } = await import("@/instrument");

      expect(mockSentry.init).not.toHaveBeenCalled();
      expect(mockSentry.lazyLoadIntegration).not.toHaveBeenCalled();
      expect(initSentry()).toBe(false);
    });
  });

  it("initializes Sentry with browserTracingIntegration only and lazy-loads Replay on idle", async () => {
    mockGetSentryEnv.mockReturnValue({
      dsn: "https://public@o0.ingest.sentry.io/123",
      mode: "production",
    });

    const idleCallbacks: Array<() => void> = [];
    window.requestIdleCallback = jest.fn((cb: IdleRequestCallback) => {
      idleCallbacks.push(() =>
        cb({
          didTimeout: false,
          timeRemaining: () => 50,
        })
      );
      return 1;
    });

    await jest.isolateModulesAsync(async () => {
      await import("@/instrument");

      expect(mockSentry.init).toHaveBeenCalledTimes(1);
      expect(mockSentry.init).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: "https://public@o0.ingest.sentry.io/123",
          environment: "production",
          sendDefaultPii: false,
          integrations: [{ name: "BrowserTracing" }],
        })
      );
      expect(mockSentry.lazyLoadIntegration).not.toHaveBeenCalled();
      expect(idleCallbacks).toHaveLength(1);

      idleCallbacks[0]();

      await waitFor(() => {
        expect(mockSentry.lazyLoadIntegration).toHaveBeenCalledWith("replayIntegration");
        expect(mockReplayIntegrationFactory).toHaveBeenCalledWith({
          maskAllText: true,
          blockAllMedia: true,
        });
        expect(mockSentry.addIntegration).toHaveBeenCalledWith({
          name: "Replay",
          options: {
            maskAllText: true,
            blockAllMedia: true,
          },
        });
      });
    });
  });

  it("falls back to setTimeout when requestIdleCallback is unavailable", async () => {
    mockGetSentryEnv.mockReturnValue({
      dsn: "https://public@o0.ingest.sentry.io/123",
      mode: "production",
    });

    // @ts-expect-error testing missing browser API fallback
    delete window.requestIdleCallback;

    jest.useFakeTimers();
    try {
      await jest.isolateModulesAsync(async () => {
        await import("@/instrument");

        expect(mockSentry.init).toHaveBeenCalledTimes(1);
        expect(mockSentry.lazyLoadIntegration).not.toHaveBeenCalled();

        jest.runAllTimers();
        await Promise.resolve();
        await Promise.resolve();

        expect(mockSentry.lazyLoadIntegration).toHaveBeenCalledWith("replayIntegration");
        expect(mockSentry.addIntegration).toHaveBeenCalledWith({
          name: "Replay",
          options: {
            maskAllText: true,
            blockAllMedia: true,
          },
        });
      });
    } finally {
      jest.useRealTimers();
    }
  });
});
