// Netlify's ignore command: exit 0 skips the build, exit 1 builds.
// Deploy previews build only when a PR can change the Playground; anything
// unexpected builds.

const SKIPPED_BRANCHES = [
  "renovate/writers",
  "renovate/plugin",
  "renovate/tooling",
];

const PLAYGROUND_PATHS = [
  /^packages\/(bdt-astro|bdt-components|[^/]+-fetcher|types|data-wranglers)\//,
  /^(netlify\.toml|pnpm-lock\.yaml|package\.json|pnpm-workspace\.yaml|\.nvmrc)$/,
];

const PULL_URL = "https://api.github.com/repos/SimonS/tdee-plaything/pulls";
const FILES_PER_PAGE = 100;

function decide({ context, branch, files }) {
  if (context !== "deploy-preview") {
    return { build: true, reason: `${context} deploys always build` };
  }
  if (SKIPPED_BRANCHES.includes(branch)) {
    return { build: false, reason: `${branch} can't change the Playground` };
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

async function getJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "netlify-ignore",
    },
  });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.json();
}

async function fetchPull(reviewId) {
  const pull = await getJson(`${PULL_URL}/${reviewId}`);
  const files = await getJson(
    `${PULL_URL}/${reviewId}/files?per_page=${FILES_PER_PAGE}`,
  );
  return {
    branch: pull.head.ref,
    files: files.length < FILES_PER_PAGE ? files.map((f) => f.filename) : null,
  };
}

async function main() {
  const context = process.env.CONTEXT;
  let pull = { branch: null, files: null };
  if (context === "deploy-preview") {
    try {
      pull = await fetchPull(process.env.REVIEW_ID);
    } catch (error) {
      console.log(`netlify-ignore: ${error.message}`);
    }
  }
  const { build, reason } = decide({ context, ...pull });
  console.log(`netlify-ignore: ${build ? "building" : "skipping"}: ${reason}`);
  process.exitCode = build ? 1 : 0;
}

if (require.main === module) {
  main();
}

module.exports = { decide };
