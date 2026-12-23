import type { PostHog, PostHogConfig } from "posthog-js";

const posthogProjectToken =
  import.meta.env.VITE_POSTHOG_PROJECT_TOKEN || import.meta.env.VITE_POSTHOG_KEY;
const posthogHost = import.meta.env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com";

const posthogConfig = {
  api_host: posthogHost,
  person_profiles: "identified_only",
  capture_pageview: false,
  opt_out_capturing_by_default: true,
  capture_pageleave: true,
} satisfies Partial<PostHogConfig>;

let posthogInstance: PostHog | null = null;
let initPromise: Promise<PostHog | null> | null = null;

/**
 * Dynamically imports and initializes PostHog only after explicit consent is granted.
 */
export async function initPostHog(): Promise<PostHog | null> {
  if (!posthogProjectToken) {
    return null;
  }
  if (posthogInstance) {
    posthogInstance.opt_in_capturing();
    return posthogInstance;
  }
  if (!initPromise) {
    initPromise = import("posthog-js").then((mod) => {
      const client = mod.default;
      client.init(posthogProjectToken, posthogConfig);
      client.opt_in_capturing();
      posthogInstance = client;
      return client;
    });
  }
  return initPromise;
}

export function capturePageview(): void {
  if (!posthogInstance) return;
  posthogInstance.capture("$pageview");
}

export function optOutPostHog(): void {
  if (!posthogInstance) return;
  posthogInstance.opt_out_capturing();
}
