import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "bdt-components",
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-support/vitest-setup.ts"],
    css: {
      include: /\.module\.css$|tokens\.css|global\.scss/,
      modules: { classNameStrategy: "non-scoped" },
    },
  },
});
