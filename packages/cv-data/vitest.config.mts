import { defineConfig } from "vitest/config";

/**
 * Pure schema tests: no DOM, no network, no filesystem. The package must stay
 * runnable in the browser, in a Route Handler and in Node, so nothing here may
 * depend on an environment.
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    include: ["src/**/*.test.ts"],
  },
});
