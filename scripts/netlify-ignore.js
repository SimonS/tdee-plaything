// Netlify's ignore command: exit 0 skips the build, exit 1 builds.
// Deploy previews build only when a PR can change the Playground. Renovate's
// branches skip theirs, apart from renovate/playground. When the branch or the
// changed files can't be read, the preview builds. GITHUB_TOKEN, when set,
// authenticates the calls to GitHub's API, which otherwise share a rate limit
// per IP address.

const RENOVATE_PREFIX = "renovate/";
const PREVIEWED_RENOVATE_BRANCH = "renovate/playground";

const PLAYGROUND_PATHS = [
  /^packages\/(bdt-astro|bdt-components|[^/]+-fetcher|types|data-wranglers)\//,
  /^(netlify\.toml|pnpm-lock\.yaml|package\.json|pnpm-workspace\.yaml|\.nvmrc)$/,
];

const PULL_URL = "https://api.github.com/repos/SimonS/tdee-plaything/pulls";
const FILES_PER_PAGE = 100;

function decide({ branch, files }) {
  if (
    branch?.startsWith(RENOVATE_PREFIX) &&
    branch !== PREVIEWED_RENOVATE_BRANCH
  ) {
    return {
      build: false,
      reason: `${branch} is a Renovate branch, and of those only ${PREVIEWED_RENOVATE_BRANCH} can build a preview`,
    };
  }
  if (!files) {
    return { build: true, reason: "the PR's changed files are unknown" };
  }
  const file = files.find((f) => PLAYGROUND_PATHS.some((p) => p.test(f)));
  return file
    ? { build: true, reason: `${file} is part of the Playground's build` }
    : {
        build: false,
        reason: "no changed file is part of the Playground's build",
      };
}

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "netlify-ignore",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.json();
}

async function fetchPull(reviewId, token) {
  const pull = await getJson(`${PULL_URL}/${reviewId}`, token);
  const files = await getJson(
    `${PULL_URL}/${reviewId}/files?per_page=${FILES_PER_PAGE}`,
    token,
  );
  return {
    branch: pull.head.ref,
    files: files.length < FILES_PER_PAGE ? files.map((f) => f.filename) : null,
  };
}

async function ignore({ CONTEXT, REVIEW_ID, GITHUB_TOKEN }) {
  if (CONTEXT !== "deploy-preview") {
    return { build: true, reason: `${CONTEXT} deploys always build` };
  }
  if (!REVIEW_ID) {
    return { build: true, reason: "REVIEW_ID is unset" };
  }
  let pull = { branch: null, files: null };
  try {
    pull = await fetchPull(REVIEW_ID, GITHUB_TOKEN);
  } catch (error) {
    console.log(`netlify-ignore: ${error.message}`);
  }
  return decide(pull);
}

async function main() {
  const { build, reason } = await ignore(process.env);
  console.log(`netlify-ignore: ${build ? "building" : "skipping"}: ${reason}`);
  process.exitCode = build ? 1 : 0;
}

if (require.main === module) {
  main();
}

module.exports = { decide, ignore };
