// ESLint config
import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    ignores: [".next/", "node_modules/", "dev.db", "drizzle/", "dist/", "out/"],
    rules: {
      "no-console": "warn",
      "@typescript-eslint/no-unused-vars": "error",
      "eqeqeq": "error",
      "curly": "error"
    }
  }
);
