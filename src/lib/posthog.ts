import type { PostHog, PostHogConfig } from "posthog-js";
import { getPostHogEnv } from "@/lib/env";

interface QueuedEvent {
  event: string;
  properties?: Record<string, unknown>;
}

let posthogInstance: PostHog | null = null;
let posthogLoadPromise: Promise<PostHog | null> | null = null;
let hasOptedIn = false;
let pendingEvents: QueuedEvent[] = [];

function createPostHogConfig(host: string): Partial<PostHogConfig> {
  return {
    api_host: host,
    person_profiles: "identified_only",
    capture_pageview: false,
    opt_out_capturing_by_default: true,
    capture_pageleave: true,
  };
}

async function loadPostHog(): Promise<PostHog | null> {
  if (posthogInstance) {
    return posthogInstance;
  }

  const { token, host, isDev } = getPostHogEnv();
  if (!token) {
    if (isDev) {
      console.warn("PostHog is disabled because VITE_POSTHOG_PROJECT_TOKEN is not set.");
    }
    return null;
  }

  if (!posthogLoadPromise) {
    posthogLoadPromise = import("posthog-js")
      .then((module) => {
        const client = module.default;
        client.init(token, createPostHogConfig(host));
        posthogInstance = client;
        return client;
      })
      .catch(() => {
        posthogLoadPromise = null;
        return null;
      });
  }

  return posthogLoadPromise;
}

export async function optInCapturing(): Promise<void> {
  hasOptedIn = true;

  const client = await loadPostHog();
  if (!client) {
    return;
  }

  if (!hasOptedIn) {
    client.opt_out_capturing();
    return;
  }

  client.opt_in_capturing();

  if (pendingEvents.length > 0) {
    const eventsToFlush = pendingEvents;
    pendingEvents = [];
    for (const item of eventsToFlush) {
      client.capture(item.event, item.properties);
    }
  }
}

export function optOutCapturing(): void {
  hasOptedIn = false;
  pendingEvents = [];

  if (posthogInstance) {
    posthogInstance.opt_out_capturing();
  }
}

export function capture(event: string, properties?: Record<string, unknown>): void {
  if (!hasOptedIn) {
    return;
  }

  if (posthogInstance) {
    posthogInstance.capture(event, properties);
    return;
  }

  if (posthogLoadPromise) {
    pendingEvents.push({ event, properties });
  }
}
