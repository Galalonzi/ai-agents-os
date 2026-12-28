import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["lib/**/*.test.ts", "lib/**/*.test.tsx"],
    environment: "node",
  },
  resolve: {
    alias: {
      "server-only": path.resolve(__dirname, "./lib/server-only-mock.ts"),
    },
  },
});
