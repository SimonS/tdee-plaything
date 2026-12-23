const config = {
  packageManager: "pnpm",
  reporters: ["html", "clear-text", "progress"],
  clearTextReporter: { reportTests: false },
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  plugins: ["@stryker-mutator/vitest-runner"],
  inPlace: true,
  disableTypeChecks: false,
  timeoutMS: 15000,
};

export default config;
