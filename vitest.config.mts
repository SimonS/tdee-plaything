import { defineConfig } from "vitest/config";

const nodePackage = (name: string) => ({
  extends: true,
  test: {
    name,
    root: `packages/${name}`,
    include: ["src/**/*.{test,spec,integration}.ts"],
  },
});

export default defineConfig({
  test: {
    globals: true,
    projects: [
      {
        ...nodePackage("bdt-astro"),
        resolve: { tsconfigPaths: true },
      },
      nodePackage("activity-fetcher"),
      nodePackage("data-wranglers"),
      nodePackage("film-fetcher"),
      nodePackage("graphql-fetcher"),
      nodePackage("overcast"),
      nodePackage("podcast-fetcher"),
      nodePackage("weight-fetcher"),
      nodePackage("wp-fetcher"),
      {
        extends: true,
        test: {
          name: "scripts",
          include: ["scripts/**/*.test.js", ".claude/hooks/*.test.js"],
        },
      },
      "packages/bdt-components",
      "packages/bdt-cdk",
    ],
  },
});
