/* Static, server-free preview build of the VKT site.
 *
 * Produces a plain client-side bundle that runs from any static file host
 * (used for the private shareable preview page). It reuses the real route
 * files and components unchanged; only the server pieces are swapped out:
 *   - no SSR shell: the app renders into a <div> (see preview/main.tsx)
 *   - memory routing synced to plain #page hashes (no server paths needed)
 *   - the products loader reads the bundled catalog instead of the admin store
 *   - API / admin routes are left out of the route tree entirely
 *   - every "/assets/..." and "/brochures/..." path is made relative so the
 *     page works wherever it is hosted
 *
 * Build: node preview/build.mjs   (from app/)
 * The production site build (vite.config.ts) is not affected by any of this. */
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import tsconfigPaths from "vite-tsconfig-paths";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** "/assets/x" -> "./assets/x" (and /brochures/) inside the app's own source. */
function relativeAssetPaths(): Plugin {
  return {
    name: "vkt-preview-relative-asset-paths",
    enforce: "pre",
    transform(code, id) {
      if (id.includes("node_modules") || !/\/src\/.*\.(ts|tsx)$/.test(id)) return null;
      const out = code.replace(/(["'`])\/(assets|brochures)\//g, "$1./$2/");
      return out === code ? null : { code: out, map: null };
    },
  };
}

export default defineConfig({
  root: here("."),
  base: "./",
  publicDir: false,
  define: { __HF_DESIGN_INSPECTOR__: "false" },
  resolve: {
    alias: [
      { find: /^@higgsfield-ai\/icons(\/.*)?$/, replacement: here("../src/lib/quanta-material-icons.ts") },
      { find: /^@tanstack\/react-start$/, replacement: here("./shims/react-start.ts") },
      { find: /^.*\/lib\/admin\/store\.server$/, replacement: here("./shims/store.ts") },
    ],
  },
  // Same reason as the main config: don't pick up a stray parent postcss config.
  css: { postcss: {} },
  build: {
    outDir: process.env.VKT_PREVIEW_OUT || here("./dist"),
    emptyOutDir: true,
    assetsDir: "app",
    chunkSizeWarningLimit: 4000,
  },
  plugins: [
    relativeAssetPaths(),
    tanstackRouter({
      target: "react",
      routesDirectory: here("../src/routes"),
      generatedRouteTree: here("./routeTree.preview.gen.ts"),
      routeFileIgnorePattern: "^(api|admin|robots|sitemap|README)",
      autoCodeSplitting: false,
    }),
    svgr({
      svgrOptions: {
        icon: true,
        svgProps: { fill: "currentColor" },
        svgoConfig: {
          plugins: [{ name: "preset-default", params: { overrides: { removeViewBox: false } } }],
        },
      },
    }),
    react(),
    tailwindcss(),
    tsconfigPaths({ root: here("..") }),
  ],
});
