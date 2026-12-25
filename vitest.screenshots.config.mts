/**
 * @file Vitest configuration for the script that renders the screens for screenshots. It is kept apart
 * from the test configuration so rendering them is not part of `bun run test`, which then needs no
 * build. It uses the same `@/` import alias.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.join(dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["scripts/screenshots/*.shots.tsx"],
  },
});
