const config = {
  packageManager: "pnpm",
  reporters: ["html", "clear-text", "progress"],
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  plugins: ["@stryker-mutator/vitest-runner"],
};

export default config;
