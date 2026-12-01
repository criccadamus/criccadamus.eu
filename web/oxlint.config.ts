import { defineConfig } from "oxlint";

import { base } from "../oxlint.config.ts";

// This package does not list `effect`, so it takes the root base without the Effect plugin.
export default defineConfig({
  ...base,
  // TanStack Router generates the route tree; its blanket `eslint-disable` is not ours to fix.
  ignorePatterns: [...(base.ignorePatterns ?? []), "src/routeTree.gen.ts"],
});
