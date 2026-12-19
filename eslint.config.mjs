import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendor assets copied from pdfjs-dist (minified third-party code):
    "public/**",
    // Local utility scripts (no app code).
    "scripts/**",
    // Non-project folders that may sit next to the workspace when it is
    // developed inside a larger sandbox (never shipped in the ZIP):
    "skills/**",
    "upload/**",
    "download/**",
    "cache/**",
    "docs/**",
  ]),
]);

export default eslintConfig;
