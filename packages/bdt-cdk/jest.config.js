const {
  overcastDependencies,
  transformIgnorePatterns,
} = require("../../jest.esm-packages");

module.exports = {
  testEnvironment: "node",
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  roots: ["<rootDir>/test"],
  testMatch: ["**/*.test.ts"],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: "tsconfig.json",
      },
    ],
    "^.+\\.jsx?$": require.resolve("babel-jest"),
  },
  transformIgnorePatterns: transformIgnorePatterns(overcastDependencies),
  setupFilesAfterEnv: ["<rootDir>/jest-setup.ts"],
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
};
