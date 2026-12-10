export function getEnv() {
  return {
    VITE_POSTHOG_PROJECT_TOKEN: import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined,
    VITE_POSTHOG_KEY: import.meta.env.VITE_POSTHOG_KEY as string | undefined,
    VITE_POSTHOG_HOST: import.meta.env.VITE_POSTHOG_HOST as string | undefined,
    VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN as string | undefined,
    MODE: import.meta.env.MODE,
    DEV: import.meta.env.DEV,
  };
}
