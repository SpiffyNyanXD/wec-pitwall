import "./lib/posthog";
import { injectSpeedInsights } from '@vercel/speed-insights';
import { inject } from '@vercel/analytics';
import React from 'react';
import { createRoot } from "react-dom/client";
import "./index.css";
import ErrorFallback from "./components/ErrorFallback";

injectSpeedInsights();
inject();

class BootErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(ErrorFallback, { error: this.state.error });
    }
    return this.props.children;
  }
}

async function bootstrap() {
  try {
    await import("./instrument");
    const Sentry = await import("@sentry/react");
    const { default: App } = await import("./App.tsx");
    const { HelmetProvider } = await import('react-helmet-async');
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query');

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

    createRoot(document.getElementById("root")!).render(
      React.createElement(React.StrictMode, null,
        React.createElement(QueryClientProvider, { client: queryClient },
          React.createElement(HelmetProvider, null,
            React.createElement(Sentry.ErrorBoundary, {
              fallback: ({ error }) => React.createElement(ErrorFallback, { error })
            },
              React.createElement(BootErrorBoundary, null,
                React.createElement(App, null)
              )
            )
          )
        )
      )
    );
  } catch (err) {
    console.error("Boot error:", err);
    const root = document.getElementById("root");
    if (!root) {
      return;
    }

    const container = document.createElement("div");
    container.style.color = "red";
    container.style.padding = "20px";
    container.style.background = "#000";
    container.style.fontFamily = "monospace";
    container.style.height = "100vh";
    container.style.overflow = "auto";

    const heading = document.createElement("h2");
    heading.textContent = "Failed to boot the application";
    container.appendChild(heading);

    if (import.meta.env.DEV) {
      const pre = document.createElement("pre");
      pre.textContent =
        err instanceof Error
          ? err.stack || err.message || String(err)
          : String(err);
      container.appendChild(pre);
    } else {
      const message = document.createElement("p");
      message.textContent = "Please reload the page and try again.";
      container.appendChild(message);
    }

    root.replaceChildren(container);
  }
}

bootstrap();
