import { replayIntegration } from "@sentry/react";

export function createReplayIntegration() {
  return replayIntegration({
    maskAllText: true,
    blockAllMedia: true,
  });
}
