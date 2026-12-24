const config = {
  packageManager: "pnpm",
  reporters: ["html", "clear-text", "progress"],
  clearTextReporter: { reportTests: false },
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  plugins: ["@stryker-mutator/vitest-runner", "./stryker-ignorers.mjs"],
  ignorers: ["console-text"],
  inPlace: true,
  disableTypeChecks: false,
  timeoutMS: 15000,
  thresholds: { high: 100, low: 100, break: 100 },
};

export default config;
