import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";
import { codecovVitePlugin } from "@codecov/vite-plugin";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { PUBLIC_STATIC_ROUTES, injectRouteSeoIntoHtml } from "./src/lib/seoMetadata";

function staticRouteShellsPlugin(): Plugin {
  return {
    name: "static-route-shells",
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      const indexHtmlPath = path.join(distDir, "index.html");
      if (!fs.existsSync(indexHtmlPath)) {
        return;
      }

      const baseHtml = fs.readFileSync(indexHtmlPath, "utf8");
      fs.writeFileSync(indexHtmlPath, injectRouteSeoIntoHtml(baseHtml, "/"), "utf8");

      for (const route of PUBLIC_STATIC_ROUTES) {
        if (route === "/") {
          continue;
        }
        const routeDir = path.join(distDir, route.replace(/^\//, ""));
        fs.mkdirSync(routeDir, { recursive: true });
        fs.writeFileSync(
          path.join(routeDir, "index.html"),
          injectRouteSeoIntoHtml(baseHtml, route),
          "utf8"
        );
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const hasSentry = !!env.SENTRY_AUTH_TOKEN;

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
      staticRouteShellsPlugin(),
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
