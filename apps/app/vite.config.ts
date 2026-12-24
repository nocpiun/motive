import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  resolve: {
    tsconfigPaths: true
  },
  server: {
    port: 5000
  },
  build: {
    outDir: "build",
    sourcemap: true
  }
});
