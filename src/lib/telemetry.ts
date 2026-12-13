import * as Sentry from "@sentry/react";

export const MOBILE_VIEWPORT_BREAKPOINT_PX = 768;

export const APP_ROUTE_PATTERNS = [
  "/",
  "/auth",
  "/drivers",
  "/drivers/:id",
  "/teams",
  "/teams/:id",
  "/circuits",
  "/circuit/:id",
  "/schedule",
  "/race/:id",
  "/standings",
  "/championship",
  "/settings",
  "/favorites",
  "/timeline",
  "/le-mans",
  "/manufacturers",
  "/notifications",
  "/privacy",
  "/cookie-policy",
  "/cookie-preferences",
  "/compare",
  "/reset-password",
  "/data-request",
  "/terms",
] as const;

export type DeviceClass = "mobile" | "desktop";

export interface NavigatorWithConnection {
  connection?: {
    effectiveType?: string;
  };
}

export interface LcpEntryLike {
  element?: Element | null;
  startTime: number;
}

export interface TelemetryMeasurements {
  app_root_mount_ms: number | null;
  app_route_ready_ms: number | null;
  app_lcp_ms: number | null;
}

export interface TelemetryState {
  lcpMaskedByTermly: boolean;
  measurements: TelemetryMeasurements;
}

const KNOWN_NETWORK_TYPES = new Set(["slow-2g", "2g", "3g", "4g"]);
const TERMLY_CLASS_PREFIX = "termly-styles-";

const telemetryState: TelemetryState = {
  lcpMaskedByTermly: false,
  measurements: {
    app_root_mount_ms: null,
    app_route_ready_ms: null,
    app_lcp_ms: null,
  },
};

let isInitialRouteLoad = true;
let lastTrackedPathname: string | null = null;
let routeTransitionStartMs = 0;

export function getTelemetryState(): TelemetryState {
  return {
    lcpMaskedByTermly: telemetryState.lcpMaskedByTermly,
    measurements: { ...telemetryState.measurements },
  };
}

export function resetTelemetryState(): void {
  telemetryState.lcpMaskedByTermly = false;
  telemetryState.measurements = {
    app_root_mount_ms: null,
    app_route_ready_ms: null,
    app_lcp_ms: null,
  };
  isInitialRouteLoad = true;
  lastTrackedPathname = null;
  routeTransitionStartMs = 0;
}

function matchesRoutePattern(pattern: string, pathname: string): boolean {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (pattern === "/") {
    return normalizedPath === "/";
  }

  const patternSegments = pattern.split("/").filter(Boolean);
  const pathSegments = normalizedPath.split("/").filter(Boolean);

  if (patternSegments.length !== pathSegments.length) {
    return false;
  }

  return patternSegments.every(
    (segment, index) => segment.startsWith(":") || segment === pathSegments[index],
  );
}

/**
 * Resolve a concrete URL pathname into a parameterized React Router route pattern.
 */
export function resolveRoutePattern(pathname: string): string {
  const cleanPath = pathname.split(/[?#]/)[0] || "/";

  for (const pattern of APP_ROUTE_PATTERNS) {
    if (matchesRoutePattern(pattern, cleanPath)) {
      return pattern;
    }
  }

  return "/*";
}

/**
 * Classify viewport width into mobile (< 768px) or desktop (>= 768px).
 */
export function getDeviceClass(viewportWidth?: number): DeviceClass {
  const width =
    typeof viewportWidth === "number"
      ? viewportWidth
      : typeof window !== "undefined"
        ? window.innerWidth
        : MOBILE_VIEWPORT_BREAKPOINT_PX;

  return width < MOBILE_VIEWPORT_BREAKPOINT_PX ? "mobile" : "desktop";
}

/**
 * Read the browser's effective network type without exposing PII.
 */
export function getEffectiveNetworkType(nav?: NavigatorWithConnection): string {
  const targetNav =
    nav ?? (typeof navigator !== "undefined" ? (navigator as NavigatorWithConnection) : undefined);
  const effectiveType = targetNav?.connection?.effectiveType?.toLowerCase();

  if (effectiveType && KNOWN_NETWORK_TYPES.has(effectiveType)) {
    return effectiveType;
  }

  return "unknown";
}

/**
 * Environment-aware Sentry traces sample rate to stay within production quota.
 */
export function getTracesSampleRate(mode?: string): number {
  return mode === "production" ? 0.2 : 1.0;
}

/**
 * Detect whether an element or any of its ancestors is a Termly CMP element (.termly-styles-*).
 */
export function isTermlyLcpElement(element: Element | null | undefined): boolean {
  let current: Element | null = element ?? null;

  while (current) {
    if (current.classList) {
      for (const cls of Array.from(current.classList)) {
        if (cls.startsWith(TERMLY_CLASS_PREFIX)) {
          return true;
        }
      }
    }
    current = current.parentElement;
  }

  return false;
}

/**
 * Return true only for elements inside #root that are not Termly CMP elements.
 */
export function isAppRootLcpElement(
  element: Element | null | undefined,
  rootElement?: Element | null,
): boolean {
  if (!element) return false;
  if (isTermlyLcpElement(element)) return false;

  const root =
    rootElement !== undefined
      ? rootElement
      : typeof document !== "undefined"
        ? document.getElementById("root")
        : null;

  if (!root) return false;

  return root.contains(element);
}

function safePerformanceNow(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return Math.round(performance.now());
  }
  return 0;
}

function safePerformanceMark(name: string, detail?: Record<string, unknown>): void {
  if (typeof performance === "undefined" || typeof performance.mark !== "function") {
    return;
  }

  try {
    performance.mark(name, detail ? { detail } : undefined);
  } catch {
    try {
      performance.mark(name);
    } catch {
      // Ignore in environments where performance.mark is restricted
    }
  }
}

function safeSetMeasurement(name: string, value: number): void {
  try {
    Sentry.setMeasurement(name, value, "millisecond");
  } catch {
    // Ignore when Sentry is not initialized
  }
}

function safeSetTag(key: string, value: string | boolean): void {
  try {
    Sentry.setTag(key, value);
  } catch {
    // Ignore when Sentry is not initialized
  }
}

/**
 * Record browser PerformanceMark and Sentry measurement when React mounts into #root.
 */
export function recordAppRootMount(nowMs?: number): number {
  const value = typeof nowMs === "number" ? Math.round(nowMs) : safePerformanceNow();
  telemetryState.measurements.app_root_mount_ms = value;
  safePerformanceMark("app_root_mount_ms", { value });
  safeSetMeasurement("app_root_mount_ms", value);
  return value;
}

/**
 * Mark the start of a client-side route navigation so lazy route readiness can be timed.
 */
export function markRouteNavigationStart(pathname: string, nowMs?: number): void {
  if (lastTrackedPathname === null) {
    lastTrackedPathname = pathname;
    return;
  }

  if (lastTrackedPathname !== pathname) {
    lastTrackedPathname = pathname;
    isInitialRouteLoad = false;
    routeTransitionStartMs = typeof nowMs === "number" ? nowMs : safePerformanceNow();
  }
}

/**
 * Record browser PerformanceMark and Sentry measurement when a route resolves and renders.
 */
export function recordAppRouteReady(routePattern: string, nowMs?: number): number {
  const currentMs = typeof nowMs === "number" ? nowMs : safePerformanceNow();
  const rawDuration = isInitialRouteLoad
    ? currentMs
    : Math.max(0, currentMs - routeTransitionStartMs);
  const value = Math.round(rawDuration);

  isInitialRouteLoad = false;
  telemetryState.measurements.app_route_ready_ms = value;
  safePerformanceMark("app_route_ready_ms", { route: routePattern, value });
  safeSetMeasurement("app_route_ready_ms", value);
  return value;
}

/**
 * Process a LargestContentfulPaint entry, tracking Termly masking and recording filtered app_lcp_ms.
 */
export function processLcpEntry(
  entry: LcpEntryLike,
  rootElement?: Element | null,
): number | null {
  const element = entry.element ?? null;

  if (isTermlyLcpElement(element)) {
    telemetryState.lcpMaskedByTermly = true;
    safeSetTag("lcp_masked_by_termly", true);
    return null;
  }

  if (!isAppRootLcpElement(element, rootElement)) {
    return null;
  }

  telemetryState.lcpMaskedByTermly = false;
  safeSetTag("lcp_masked_by_termly", false);

  const value = Math.round(entry.startTime);
  telemetryState.measurements.app_lcp_ms = value;
  safePerformanceMark("app_lcp_ms", { value });
  safeSetMeasurement("app_lcp_ms", value);
  return value;
}

/**
 * Start a buffered PerformanceObserver for largest-contentful-paint entries,
 * filtering out Termly overlays and elements outside #root.
 */
export function startAppLcpObserver(): PerformanceObserver | null {
  if (typeof PerformanceObserver === "undefined") {
    return null;
  }

  try {
    const observer = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        processLcpEntry(entry as unknown as LcpEntryLike);
      }
    });
    observer.observe({ type: "largest-contentful-paint", buffered: true });
    return observer;
  } catch {
    return null;
  }
}

/**
 * Apply telemetry tags to the active Sentry scope.
 */
export function applyTelemetryScopeTags(): void {
  safeSetTag("device_class", getDeviceClass());
  safeSetTag("network_type", getEffectiveNetworkType());
  safeSetTag("lcp_masked_by_termly", telemetryState.lcpMaskedByTermly);
}

/**
 * Enrich outgoing Sentry transaction events with mobile/network/Termly tags
 * and any recorded custom measurements.
 */
export function applyTelemetryTransactionContext<
  T extends {
    tags?: Record<string, unknown>;
    measurements?: Record<string, { value: number; unit?: string }>;
  },
>(event: T): T {
  const tags: Record<string, unknown> = {
    ...(event.tags ?? {}),
    device_class: getDeviceClass(),
    network_type: getEffectiveNetworkType(),
    lcp_masked_by_termly: telemetryState.lcpMaskedByTermly,
  };

  const measurements: Record<string, { value: number; unit?: string }> = {
    ...(event.measurements ?? {}),
  };

  const { app_root_mount_ms, app_route_ready_ms, app_lcp_ms } = telemetryState.measurements;

  if (app_root_mount_ms !== null && measurements.app_root_mount_ms === undefined) {
    measurements.app_root_mount_ms = { value: app_root_mount_ms, unit: "millisecond" };
  }
  if (app_route_ready_ms !== null && measurements.app_route_ready_ms === undefined) {
    measurements.app_route_ready_ms = { value: app_route_ready_ms, unit: "millisecond" };
  }
  if (app_lcp_ms !== null && measurements.app_lcp_ms === undefined) {
    measurements.app_lcp_ms = { value: app_lcp_ms, unit: "millisecond" };
  }

  event.tags = tags;
  if (Object.keys(measurements).length > 0) {
    event.measurements = measurements;
  }

  return event;
}
