import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "bdt-cdk",
    globals: true,
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/vitest-setup.ts"],
  },
});
