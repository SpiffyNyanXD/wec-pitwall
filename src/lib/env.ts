export interface PostHogEnv {
  token: string;
  host: string;
  isDev: boolean;
}

export interface SentryEnv {
  dsn: string;
  mode: string;
}

export function getPostHogEnv(): PostHogEnv {
  return {
    token: import.meta.env.VITE_POSTHOG_PROJECT_TOKEN || import.meta.env.VITE_POSTHOG_KEY || "",
    host: import.meta.env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com",
    isDev: Boolean(import.meta.env.DEV),
  };
}

export function getSentryEnv(): SentryEnv {
  return {
    dsn: import.meta.env.VITE_SENTRY_DSN || "",
    mode: import.meta.env.MODE,
  };
}
