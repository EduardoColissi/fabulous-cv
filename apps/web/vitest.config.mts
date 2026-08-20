import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * The DOM environment only arrives with the first component test; until then
 * node is enough and cheaper.
 *
 * Extension is .mts (not .ts) so Vite loads it as ESM without a warning.
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      // fileURLToPath, not URL.pathname: on Windows the pathname comes through
      // as "/C:/Users/..." and the alias never resolves.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
