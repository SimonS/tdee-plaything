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
      nodePackage("activity-fetcher"),
      nodePackage("data-wranglers"),
      nodePackage("film-fetcher"),
      nodePackage("graphql-fetcher"),
      nodePackage("lifelog-fetcher"),
      nodePackage("overcast"),
      nodePackage("podcast-fetcher"),
      nodePackage("weight-fetcher"),
      nodePackage("wp-fetcher"),
      {
        extends: true,
        test: { name: "scripts", include: ["scripts/**/*.test.js"] },
      },
      "packages/bdt-components",
      "packages/bdt-cdk",
    ],
  },
});
