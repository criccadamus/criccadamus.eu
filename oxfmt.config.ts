import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  tabWidth: 2,
  useTabs: false,
  endOfLine: "lf",
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  insertFinalNewline: true,
  sortPackageJson: {
    sortScripts: true,
  },
  sortImports: {
    order: "asc",
    newlinesBetween: true,
    internalPattern: ["@/"],
    sortSideEffects: false,
    groups: [
      ["builtin"],
      ["external", "type-external"],
      ["internal", "type-internal"],
      ["parent", "type-parent"],
      ["sibling", "type-sibling"],
      ["index", "type-index"],
      ["unknown"],
    ],
  },
  sortTailwindcss: {
    stylesheet: "./web/src/styles.css",
    attributes: ["class", "className"],
    functions: ["clsx", "cn", "cva", "twMerge"],
    preserveDuplicates: false,
    preserveWhitespace: false,
  },
  ignorePatterns: ["web/src/routeTree.gen.ts", "bun.lock", "**/*.d.ts"],
});
