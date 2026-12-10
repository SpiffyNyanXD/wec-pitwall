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
    const sentryEnabled = Boolean(import.meta.env.VITE_SENTRY_DSN);

    const [
      { default: App },
      { HelmetProvider },
      { QueryClient, QueryClientProvider },
      Sentry,
    ] = await Promise.all([
      import("./App.tsx"),
      import('react-helmet-async'),
      import('@tanstack/react-query'),
      sentryEnabled
        ? Promise.all([import("./instrument"), import("@sentry/react")]).then(([, sentryModule]) => sentryModule)
        : Promise.resolve(null),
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

    const appTree = React.createElement(
      BootErrorBoundary,
      null,
      React.createElement(App, null)
    );

    const guardedTree = Sentry
      ? React.createElement(
          Sentry.ErrorBoundary,
          {
            fallback: ({ error }) =>
              React.createElement(ErrorFallback, {
                error: error instanceof Error ? error : null,
              }),
          },
          appTree
        )
      : appTree;

    createRoot(document.getElementById("root")!).render(
      React.createElement(React.StrictMode, null,
        React.createElement(QueryClientProvider, { client: queryClient },
          React.createElement(HelmetProvider, null, guardedTree)
        )
      )
    );
  } catch (err) {
    console.error("Boot error:", err);
    document.getElementById("root")!.innerHTML = `
      <div style="color: red; padding: 20px; background: #000; font-family: monospace; height: 100vh; overflow: auto;">
        <h2>Failed to boot the application</h2>
        <pre>${err instanceof Error ? err.stack : String(err)}</pre>
      </div>
    `;
  }
}

bootstrap();
