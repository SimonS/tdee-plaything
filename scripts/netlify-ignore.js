// Netlify's ignore command: exit 0 skips the build, exit 1 builds.
// Deploy previews build only when a PR can change the Playground. Renovate's
// branches skip theirs, apart from renovate/playground. Production builds only
// when the changes since the last commit built can affect the Playground, or
// when a build hook or a rebuild of the same commit asks for it. When the
// branch or the changed files can't be read, either builds. GITHUB_TOKEN, when
// set, authenticates the calls to GitHub's API, which otherwise share a rate
// limit per IP address.

const RENOVATE_PREFIX = "renovate/";
const PREVIEWED_RENOVATE_BRANCH = "renovate/playground";

const PLAYGROUND_PATHS = [
  /^scripts\/keep-artwork\//,
  /^packages\/(bdt-astro|bdt-components|[^/]+-fetcher|types|data-wranglers)\//,
  /^(netlify\.toml|pnpm-lock\.yaml|package\.json|pnpm-workspace\.yaml|tsconfig\.base\.json|\.nvmrc)$/,
];

const REPO_URL = "https://api.github.com/repos/SimonS/tdee-plaything";
const PULL_URL = `${REPO_URL}/pulls`;
const FILES_PER_PAGE = 100;
const MAX_COMPARED_FILES = 300;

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

async function fetchComparedFiles(range, token) {
  const { status, files } = await getJson(
    `${REPO_URL}/compare/${range}`,
    token,
  );
  if (status !== "ahead") {
    throw new Error(`the new commit is ${status}, not ahead`);
  }
  if (files.length >= MAX_COMPARED_FILES) {
    throw new Error(`GitHub lists at most ${MAX_COMPARED_FILES} files`);
  }
  return files.flatMap((f) =>
    f.previous_filename ? [f.filename, f.previous_filename] : [f.filename],
  );
}

async function ignoreProduction({
  CACHED_COMMIT_REF,
  COMMIT_REF,
  INCOMING_HOOK_TITLE,
  GITHUB_TOKEN,
}) {
  if (INCOMING_HOOK_TITLE) {
    return {
      build: true,
      reason: `the build hook ${INCOMING_HOOK_TITLE} triggered it`,
    };
  }
  if (!CACHED_COMMIT_REF) {
    return { build: true, reason: "CACHED_COMMIT_REF is unset" };
  }
  if (CACHED_COMMIT_REF === COMMIT_REF) {
    return {
      build: true,
      reason: `${COMMIT_REF} is also the last commit built`,
    };
  }
  const range = `${CACHED_COMMIT_REF}...${COMMIT_REF}`;
  try {
    const files = await fetchComparedFiles(range, GITHUB_TOKEN);
    const { build, reason } = decide({ files });
    return { build, reason: `in ${range}, ${reason}` };
  } catch (error) {
    return {
      build: true,
      reason: `the files changed in ${range} are unknown: ${error.message}`,
    };
  }
}

async function ignorePreview({ REVIEW_ID, GITHUB_TOKEN }) {
  if (!REVIEW_ID) {
    return { build: true, reason: "REVIEW_ID is unset" };
  }
  try {
    return decide(await fetchPull(REVIEW_ID, GITHUB_TOKEN));
  } catch (error) {
    console.log(`netlify-ignore: ${error.message}`);
    return decide({});
  }
}

async function ignore(env) {
  if (env.CONTEXT === "production") {
    return ignoreProduction(env);
  }
  if (env.CONTEXT === "deploy-preview") {
    return ignorePreview(env);
  }
  return { build: true, reason: `${env.CONTEXT} deploys always build` };
}

async function main() {
  const { build, reason } = await ignore(process.env);
  console.log(`netlify-ignore: ${build ? "building" : "skipping"}: ${reason}`);
  process.exitCode = build ? 1 : 0;
}

// Stryker disable next-line ConditionalExpression,EqualityOperator,CallExpression: a test runs the script in a child process, where no mutant is active
if (require.main === module) main();

module.exports = { decide, ignore, main };
