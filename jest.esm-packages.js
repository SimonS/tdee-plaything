const overcastDependencies = [
  "axios-cookiejar-support",
  "http-cookie-agent",
  "agent-base",
  "tough-cookie",
  "axios",
  "deasync",
];

const graphqlRequestDependencies = [
  "graphql-request",
  "graphql",
  "@graphql-typed-document-node",
  "extract-files",
  "form-data",
  "get-stream",
];

const transformIgnorePatterns = (packages) => {
  const names = packages.join("|");
  return [
    `/node_modules/\\.pnpm/(?!(${names})@)[^/]+/node_modules/`,
    `/node_modules/(?!${names})/`,
  ];
};

module.exports = {
  overcastDependencies,
  graphqlRequestDependencies,
  transformIgnorePatterns,
};
