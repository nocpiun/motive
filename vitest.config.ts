import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "core", root: "packages/core", environment: "node" } },
      { test: { name: "physics", root: "packages/physics", environment: "node" } },
      { test: { name: "ui", root: "packages/ui", environment: "jsdom" } },
      {
        extends: "./apps/app/vite.config.ts",
        test: { name: "app", root: "apps/app", environment: "jsdom" }
      }
    ],
    coverage: {
      provider: "v8",
      include: ["apps/app/src/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
      exclude: ["**/*.test.{ts,tsx}", "**/*.d.ts"],
      reporter: ["text", "html", "lcov"]
    }
  }
});
