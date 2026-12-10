import type { PostHog, PostHogConfig } from "posthog-js";
import { getEnv } from "@/lib/env";

let posthogInstance: PostHog | null = null;
let loadPromise: Promise<PostHog | null> | null = null;
let isOptedIn = false;
let hasPendingPageview = false;
let warnedMissingToken = false;

function getPostHogConfig(): { token: string | undefined; config: Partial<PostHogConfig>; isDev: boolean } {
  const env = getEnv();
  const token = env.VITE_POSTHOG_PROJECT_TOKEN || env.VITE_POSTHOG_KEY;
  const host = env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com";

  return {
    token,
    isDev: env.DEV,
    config: {
      api_host: host,
      person_profiles: "identified_only",
      capture_pageview: false,
      opt_out_capturing_by_default: true,
      capture_pageleave: true,
    } satisfies Partial<PostHogConfig>,
  };
}

async function loadPostHog(): Promise<PostHog | null> {
  if (posthogInstance) {
    return posthogInstance;
  }

  const { token, config, isDev } = getPostHogConfig();
  if (!token) {
    if (isDev && !warnedMissingToken) {
      warnedMissingToken = true;
      console.warn("PostHog is disabled because VITE_POSTHOG_PROJECT_TOKEN is not set.");
    }
    return null;
  }

  if (!loadPromise) {
    loadPromise = import("posthog-js")
      .then((module) => {
        const client = module.default;
        client.init(token, config);
        posthogInstance = client;
        return client;
      })
      .catch((err) => {
        loadPromise = null;
        if (isDev) {
          console.warn("Failed to load PostHog:", err);
        }
        return null;
      });
  }

  return loadPromise;
}

export const posthog = {
  opt_in_capturing(): Promise<void> {
    isOptedIn = true;
    return loadPostHog().then((client) => {
      if (!client) {
        return;
      }

      if (!isOptedIn) {
        client.opt_out_capturing();
        return;
      }

      client.opt_in_capturing();

      if (hasPendingPageview) {
        hasPendingPageview = false;
        client.capture("$pageview");
      }
    });
  },

  opt_out_capturing(): void {
    isOptedIn = false;
    hasPendingPageview = false;
    if (posthogInstance) {
      posthogInstance.opt_out_capturing();
    }
  },

  capture(eventName: string, properties?: Record<string, unknown>): void {
    if (eventName === "$pageview") {
      if (isOptedIn && posthogInstance) {
        posthogInstance.capture("$pageview", properties);
      } else {
        hasPendingPageview = true;
      }
      return;
    }

    if (isOptedIn && posthogInstance) {
      posthogInstance.capture(eventName, properties);
    }
  },
};

export function __resetPostHogForTests(): void {
  posthogInstance = null;
  loadPromise = null;
  isOptedIn = false;
  hasPendingPageview = false;
  warnedMissingToken = false;
}
