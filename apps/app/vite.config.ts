import { spawnSync } from "node:child_process";
import { defineConfig } from "vite";

const commit = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: import.meta.dirname,
  encoding: "utf8"
});
const commitHash = (
  commit.status === 0
  ? commit.stdout.trim()
  : process.env.GITHUB_SHA ?? ""
);

export default defineConfig({
  base: "./",
  define: {
    "import.meta.env.VITE_COMMIT_HASH": JSON.stringify(commitHash)
  },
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
