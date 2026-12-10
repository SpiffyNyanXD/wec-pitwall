import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { codecovVitePlugin } from "@codecov/vite-plugin";
import { sentryVitePlugin } from "@sentry/vite-plugin";

function getSupabaseOrigin(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const hasSentry = !!env.SENTRY_AUTH_TOKEN;
  const supabaseOrigin = getSupabaseOrigin(env.VITE_SUPABASE_URL);

  const supabasePreconnectPlugin = {
    name: "supabase-preconnect",
    transformIndexHtml() {
      if (!supabaseOrigin) return [];
      return [
        {
          tag: "link",
          attrs: { rel: "preconnect", href: supabaseOrigin, crossorigin: true },
          injectTo: "head-prepend" as const,
        },
        {
          tag: "link",
          attrs: { rel: "dns-prefetch", href: supabaseOrigin },
          injectTo: "head-prepend" as const,
        },
      ];
    },
  };

  return {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(process.env.VITE_SUPABASE_URL || ""),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || ""),
    },
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [
      react(),
      supabasePreconnectPlugin,
      codecovVitePlugin({
        enableBundleAnalysis: process.env.CODECOV_TOKEN !== undefined,
        bundleName: "wec-pitwall",
        uploadToken: process.env.CODECOV_TOKEN,
      }),
      hasSentry && sentryVitePlugin({
        org: env.SENTRY_ORG,
        project: env.SENTRY_PROJECT,
        authToken: env.SENTRY_AUTH_TOKEN,
        sourcemaps: {
          assets: "./dist/**",
          filesToDeleteAfterUpload: "./dist/**/*.map",
        },
        telemetry: false,
      }),
    ].filter(Boolean),
    build: {
      sourcemap: hasSentry,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
