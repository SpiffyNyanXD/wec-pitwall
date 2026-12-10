import { injectSpeedInsights } from '@vercel/speed-insights';
import { inject } from '@vercel/analytics';
import React from 'react';
import { createRoot } from "react-dom/client";
import "./index.css";
import ErrorFallback from "./components/ErrorFallback";
import {
  attachEarlyErrorHandlers,
  reportEarlyError,
  scheduleSentryLoad,
} from "@/lib/sentryLoader";

injectSpeedInsights();
inject();
attachEarlyErrorHandlers();

export class BootErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    reportEarlyError(error, { componentStack: errorInfo.componentStack });
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(ErrorFallback, { error: this.state.error });
    }
    return this.props.children;
  }
}

export async function bootstrap() {
  try {
    const [
      { default: App },
      { HelmetProvider },
      { QueryClient, QueryClientProvider },
    ] = await Promise.all([
      import("./App.tsx"),
      import('react-helmet-async'),
      import('@tanstack/react-query'),
    ]);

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

    const rootElement = document.getElementById("root");
    if (!rootElement) {
      return;
    }

    createRoot(rootElement).render(
      React.createElement(React.StrictMode, null,
        React.createElement(QueryClientProvider, { client: queryClient },
          React.createElement(HelmetProvider, null,
            React.createElement(BootErrorBoundary, null,
              React.createElement(App, null)
            )
          )
        )
      )
    );

    scheduleSentryLoad();
  } catch (err) {
    reportEarlyError(err);
    console.error("Boot error:", err);
    const rootElement = document.getElementById("root");
    if (rootElement) {
      rootElement.innerHTML = `
        <div style="color: red; padding: 20px; background: #000; font-family: monospace; height: 100vh; overflow: auto;">
          <h2>Failed to boot the application</h2>
          <pre>${err instanceof Error ? err.stack : String(err)}</pre>
        </div>
      `;
    }
  }
}

if (typeof document !== "undefined" && document.getElementById("root")) {
  void bootstrap();
}
