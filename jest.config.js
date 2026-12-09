const {
  overcastDependencies,
  graphqlRequestDependencies,
  transformIgnorePatterns,
} = require("./jest.esm-packages");

module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["./packages", "./scripts"],
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { diagnostics: { ignoreCodes: ["TS151001"] } }],
    "^.+\\.jsx?$": require.resolve("babel-jest"),
  },
  testPathIgnorePatterns: [
    "/node_modules/",
    "/.cache/",
    "/bdt-components/",
    "/bdt-cdk/",
  ],
  transformIgnorePatterns: transformIgnorePatterns([
    ...overcastDependencies,
    ...graphqlRequestDependencies,
  ]),
  testRegex: "(/__tests__/.*|(\\.|/)(test|spec|integration))\\.[jt]sx?$",
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  setupFilesAfterEnv: ["<rootDir>/jest-setup.ts"],
  workerIdleMemoryLimit: "1MB",
};
