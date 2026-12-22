import { fileURLToPath } from "node:url";

import nested from "postcss-nested";
import { defineConfig } from "vitest/config";

export default defineConfig({
	base: "./",
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url))
		}
	},
	css: {
		postcss: {
			plugins: [nested()]
		}
	},
	server: {
		port: 5000
	},
	build: {
		outDir: "build",
		sourcemap: true
	},
	test: {
		environment: "jsdom",
		coverage: {
			provider: "v8",
			include: ["src/**/*.{ts,tsx}"],
			exclude: ["**/*.test.{ts,tsx}", "**/*.d.ts"],
			reporter: ["text", "html", "lcov"]
		}
	}
});
