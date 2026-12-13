import * as Sentry from "@sentry/react";
import {
  applyTelemetryTransactionContext,
  getDeviceClass,
  getEffectiveNetworkType,
  getTelemetryState,
  getTracesSampleRate,
  isAppRootLcpElement,
  isTermlyLcpElement,
  markRouteNavigationStart,
  processLcpEntry,
  recordAppRootMount,
  recordAppRouteReady,
  resetTelemetryState,
  resolveRoutePattern,
} from "@/lib/telemetry";

jest.mock("@sentry/react", () => ({
  setMeasurement: jest.fn(),
  setTag: jest.fn(),
}));

describe("Telemetry helpers", () => {
  const mockedSetMeasurement = Sentry.setMeasurement as jest.Mock;
  const mockedSetTag = Sentry.setTag as jest.Mock;
  let markSpy: jest.Mock;

  beforeEach(() => {
    resetTelemetryState();
    jest.clearAllMocks();
    markSpy = jest.fn();
    Object.defineProperty(globalThis.performance, "mark", {
      value: markSpy,
      configurable: true,
      writable: true,
    });
    document.body.innerHTML = '<div id="root"></div>';
  });

  describe("resolveRoutePattern", () => {
    it("resolves static routes to their canonical patterns", () => {
      expect(resolveRoutePattern("/")).toBe("/");
      expect(resolveRoutePattern("/drivers")).toBe("/drivers");
      expect(resolveRoutePattern("/standings")).toBe("/standings");
      expect(resolveRoutePattern("/schedule")).toBe("/schedule");
      expect(resolveRoutePattern("/le-mans")).toBe("/le-mans");
      expect(resolveRoutePattern("/cookie-preferences")).toBe("/cookie-preferences");
      expect(resolveRoutePattern("/compare")).toBe("/compare");
    });

    it("resolves dynamic routes to parameterized patterns", () => {
      expect(resolveRoutePattern("/drivers/antonio-fuoco")).toBe("/drivers/:id");
      expect(resolveRoutePattern("/teams/ferrari-af-corse")).toBe("/teams/:id");
      expect(resolveRoutePattern("/circuit/spa-francorchamps")).toBe("/circuit/:id");
      expect(resolveRoutePattern("/race/imola-2026")).toBe("/race/:id");
    });

    it("strips query strings and hashes before matching", () => {
      expect(resolveRoutePattern("/drivers/42?season=2026#stats")).toBe("/drivers/:id");
      expect(resolveRoutePattern("/standings?class=hypercar")).toBe("/standings");
    });

    it("maps unknown paths to catch-all pattern", () => {
      expect(resolveRoutePattern("/does-not-exist")).toBe("/*");
      expect(resolveRoutePattern("/drivers/42/extra/segment")).toBe("/*");
    });
  });

  describe("getDeviceClass", () => {
    it("classifies viewports under 768px as mobile", () => {
      expect(getDeviceClass(360)).toBe("mobile");
      expect(getDeviceClass(390)).toBe("mobile");
      expect(getDeviceClass(767)).toBe("mobile");
    });

    it("classifies viewports 768px and wider as desktop", () => {
      expect(getDeviceClass(768)).toBe("desktop");
      expect(getDeviceClass(1024)).toBe("desktop");
      expect(getDeviceClass(1440)).toBe("desktop");
    });

    it("falls back to window.innerWidth when width is omitted", () => {
      Object.defineProperty(window, "innerWidth", {
        value: 360,
        configurable: true,
        writable: true,
      });
      expect(getDeviceClass()).toBe("mobile");

      Object.defineProperty(window, "innerWidth", {
        value: 1280,
        configurable: true,
        writable: true,
      });
      expect(getDeviceClass()).toBe("desktop");
    });
  });

  describe("getEffectiveNetworkType", () => {
    it("returns known effective network types", () => {
      expect(getEffectiveNetworkType({ connection: { effectiveType: "4g" } })).toBe("4g");
      expect(getEffectiveNetworkType({ connection: { effectiveType: "3g" } })).toBe("3g");
      expect(getEffectiveNetworkType({ connection: { effectiveType: "2g" } })).toBe("2g");
      expect(getEffectiveNetworkType({ connection: { effectiveType: "slow-2g" } })).toBe("slow-2g");
    });

    it("returns unknown when connection metadata is unavailable or unrecognized", () => {
      expect(getEffectiveNetworkType({})).toBe("unknown");
      expect(getEffectiveNetworkType({ connection: {} })).toBe("unknown");
      expect(getEffectiveNetworkType({ connection: { effectiveType: "5g-custom" } })).toBe("unknown");
    });
  });

  describe("getTracesSampleRate", () => {
    it("reduces sample rate in production and keeps full sampling in non-production", () => {
      expect(getTracesSampleRate("production")).toBe(0.2);
      expect(getTracesSampleRate("development")).toBe(1.0);
      expect(getTracesSampleRate("test")).toBe(1.0);
    });
  });

  describe("Termly LCP element filtering", () => {
    it("identifies Termly elements and their descendants via .termly-styles-* classes", () => {
      const termlyBanner = document.createElement("div");
      termlyBanner.className = "termly-styles-message-e9e76f";
      const termlyChild = document.createElement("p");
      termlyChild.textContent = "We use cookies";
      termlyBanner.appendChild(termlyChild);
      document.body.appendChild(termlyBanner);

      expect(isTermlyLcpElement(termlyBanner)).toBe(true);
      expect(isTermlyLcpElement(termlyChild)).toBe(true);
      expect(isAppRootLcpElement(termlyBanner)).toBe(false);
      expect(isAppRootLcpElement(termlyChild)).toBe(false);
    });

    it("ignores elements outside #root even if they are not Termly", () => {
      const outsideEl = document.createElement("div");
      outsideEl.className = "external-widget";
      document.body.appendChild(outsideEl);

      expect(isTermlyLcpElement(outsideEl)).toBe(false);
      expect(isAppRootLcpElement(outsideEl)).toBe(false);
    });

    it("accepts non-Termly elements inside #root", () => {
      const root = document.getElementById("root")!;
      const heroHeading = document.createElement("h1");
      heroHeading.className = "text-2xl font-bold";
      root.appendChild(heroHeading);

      expect(isTermlyLcpElement(heroHeading)).toBe(false);
      expect(isAppRootLcpElement(heroHeading)).toBe(true);
    });

    it("flags lcp_masked_by_termly and skips app_lcp_ms for Termly LCP entries", () => {
      const termlyEl = document.createElement("div");
      termlyEl.className = "termly-styles-message-e9e76f";
      document.body.appendChild(termlyEl);

      const result = processLcpEntry({ element: termlyEl, startTime: 3048.4 });

      expect(result).toBeNull();
      expect(getTelemetryState().lcpMaskedByTermly).toBe(true);
      expect(getTelemetryState().measurements.app_lcp_ms).toBeNull();
      expect(mockedSetTag).toHaveBeenCalledWith("lcp_masked_by_termly", true);
      expect(mockedSetMeasurement).not.toHaveBeenCalled();
      expect(markSpy).not.toHaveBeenCalled();
    });

    it("records app_lcp_ms mark and Sentry measurement for valid #root LCP entries", () => {
      const root = document.getElementById("root")!;
      const card = document.createElement("section");
      root.appendChild(card);

      const result = processLcpEntry({ element: card, startTime: 6120.7 });

      expect(result).toBe(6121);
      expect(getTelemetryState().lcpMaskedByTermly).toBe(false);
      expect(getTelemetryState().measurements.app_lcp_ms).toBe(6121);
      expect(mockedSetTag).toHaveBeenCalledWith("lcp_masked_by_termly", false);
      expect(mockedSetMeasurement).toHaveBeenCalledWith("app_lcp_ms", 6121, "millisecond");
      expect(markSpy).toHaveBeenCalledWith("app_lcp_ms", { detail: { value: 6121 } });
    });
  });

  describe("Mount, route-ready, and transaction context helpers", () => {
    it("records app_root_mount_ms mark and Sentry measurement", () => {
      const value = recordAppRootMount(5969.2);

      expect(value).toBe(5969);
      expect(markSpy).toHaveBeenCalledWith("app_root_mount_ms", { detail: { value: 5969 } });
      expect(mockedSetMeasurement).toHaveBeenCalledWith("app_root_mount_ms", 5969, "millisecond");
    });

    it("records app_route_ready_ms for initial load and subsequent SPA navigations", () => {
      markRouteNavigationStart("/", 100);
      const initialReady = recordAppRouteReady("/", 6100.4);
      expect(initialReady).toBe(6100);
      expect(markSpy).toHaveBeenCalledWith("app_route_ready_ms", {
        detail: { route: "/", value: 6100 },
      });
      expect(mockedSetMeasurement).toHaveBeenCalledWith("app_route_ready_ms", 6100, "millisecond");

      markRouteNavigationStart("/drivers/42", 7000);
      const navReady = recordAppRouteReady("/drivers/:id", 7245.6);
      expect(navReady).toBe(246);
      expect(markSpy).toHaveBeenCalledWith("app_route_ready_ms", {
        detail: { route: "/drivers/:id", value: 246 },
      });
      expect(mockedSetMeasurement).toHaveBeenCalledWith("app_route_ready_ms", 246, "millisecond");
    });

    it("enriches Sentry transactions with mobile/network/Termly tags and measurements", () => {
      Object.defineProperty(window, "innerWidth", {
        value: 360,
        configurable: true,
        writable: true,
      });

      const termlyEl = document.createElement("div");
      termlyEl.className = "termly-styles-message-e9e76f";
      document.body.appendChild(termlyEl);

      recordAppRootMount(6010);
      recordAppRouteReady("/drivers/:id", 6250);
      processLcpEntry({ element: termlyEl, startTime: 3048 });

      const enriched = applyTelemetryTransactionContext({
        tags: { existing: "yes" },
        measurements: {},
      });

      expect(enriched.tags).toEqual({
        existing: "yes",
        device_class: "mobile",
        network_type: "unknown",
        lcp_masked_by_termly: true,
      });
      expect(enriched.measurements).toEqual({
        app_root_mount_ms: { value: 6010, unit: "millisecond" },
        app_route_ready_ms: { value: 6250, unit: "millisecond" },
      });
    });
  });
});
