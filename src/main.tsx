import "./lib/posthog";
import { injectSpeedInsights } from "@vercel/speed-insights";
import { inject } from "@vercel/analytics";
import React from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import App from "./App";
import BootErrorBoundary from "@/components/BootErrorBoundary";
import { scheduleSentryInit } from "@/lib/deferredSentry";

injectSpeedInsights();
inject();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10,
      gcTime: 1000 * 60 * 60,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

try {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <HelmetProvider>
          <BootErrorBoundary>
            <App />
          </BootErrorBoundary>
        </HelmetProvider>
      </QueryClientProvider>
    </React.StrictMode>
  );
  scheduleSentryInit();
} catch (err) {
  console.error("Boot error:", err);
  document.getElementById("root")!.innerHTML = `
      <div style="color: red; padding: 20px; background: #000; font-family: monospace; height: 100vh; overflow: auto;">
        <h2>Failed to boot the application</h2>
        <pre>${err instanceof Error ? err.stack : String(err)}</pre>
      </div>
    `;
}
