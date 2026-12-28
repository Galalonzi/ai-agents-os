import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["lib/**/*.test.ts", "lib/**/*.test.tsx"],
    environment: "node",
  },
  resolve: {
    alias: {
      "server-only": "./lib/server-only-mock.ts",
      "@": "./",
    },
  },
});
