import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: [
      ".next/",
      "node_modules/",
      "dev.db",
      "drizzle/",
      "dist/",
      "out/"
    ],
    rules: {
      "no-console": "warn",
      "@typescript-eslint/no-unused-vars": "error",
      "eqeqeq": "error",
      "curly": "error"
    }
  }
);
