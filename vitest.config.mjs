import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));
const extensionOrder = [
  "",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  "/index.ts",
  "/index.tsx",
  "/index.js",
  "/index.jsx",
];

/**
 * Mirrors the project's tsconfig/jsconfig path mapping:
 *   "@/*" -> ["./src/*", "./*"]
 * (src first, then the repository root).
 */
function resolveAtAlias(source) {
  if (!source.startsWith("@/")) return null;
  const rest = source.slice(2);
  for (const base of [path.join(root, "src", rest), path.join(root, rest)]) {
    for (const ext of extensionOrder) {
      const candidate = base + ext;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    }
  }
  return null;
}

export default defineConfig({
  plugins: [
    {
      name: "maros-at-alias",
      enforce: "pre",
      resolveId(source) {
        return resolveAtAlias(source);
      },
    },
  ],
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.{js,ts}"],
  },
});
