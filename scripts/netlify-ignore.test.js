import { spawnSync } from "node:child_process";
import nock from "nock";
import { decide, ignore, main } from "./netlify-ignore";

const preview = (branch, files) => decide({ branch, files });

describe("decide", () => {
  it.each([
    "renovate/writers",
    "renovate/plugin",
    "renovate/tooling",
    "renovate/lock-file-maintenance",
    "renovate/security",
    "renovate/major-security",
    "renovate/astro-7.x",
  ])("skips a preview of %s", (branch) => {
    expect(preview(branch, ["pnpm-lock.yaml"]).build).toBe(false);
  });

  it("builds a preview of renovate/playground", () => {
    expect(preview("renovate/playground", ["pnpm-lock.yaml"]).build).toBe(true);
  });

  it.each(["renovate-config", "chore/renovate/config"])(
    "builds a preview of %s, which isn't Renovate's",
    (branch) => {
      expect(preview(branch, ["pnpm-lock.yaml"]).build).toBe(true);
    },
  );

  it("skips a preview of renovate/playground that changes no Playground file", () => {
    expect(preview("renovate/playground", ["README.md"]).build).toBe(false);
  });

  it("builds a preview when the branch is unknown", () => {
    expect(preview(null, null).build).toBe(true);
  });

  it.each([
    "packages/bdt-astro/src/pages/index.astro",
    "packages/bdt-components/src/Chart.tsx",
    "packages/film-fetcher/src/getAllFilms.ts",
    "packages/types/index.ts",
    "packages/data-wranglers/src/index.ts",
    "scripts/keep-artwork/index.js",
    "netlify.toml",
    "pnpm-lock.yaml",
    "package.json",
    "pnpm-workspace.yaml",
    "tsconfig.base.json",
    ".nvmrc",
  ])("builds a preview of a PR that changes %s", (file) => {
    expect(preview("fix/something", ["README.md", file]).build).toBe(true);
  });

  it.each([
    [["packages/bdt-customisations/lib/letterboxd-fetcher.php"]],
    [["packages/bdt-cdk/lambda/overcast.ts", "packages/overcast/src/index.ts"]],
    [[".github/workflows/test.yml", "README.md"]],
    [["packages/bdt-astro-old/notes.md", "packages/fetcher/README.md"]],
    [["packages/bdt-cdk/package.json"]],
    [["scripts/mutation-gate.sh", "docs/scripts/keep-artwork/notes.md"]],
    [["docs/packages/types/notes.md"]],
    [["package.json.md", "docs/package.json"]],
  ])("skips a preview of a PR that changes only %j", (files) => {
    expect(preview("fix/something", files).build).toBe(false);
  });

  it("builds a preview when the changed files are unknown, saying so", () => {
    expect(preview("fix/something", null)).toEqual({
      build: true,
      reason: "the PR's changed files are unknown",
    });
  });

  it("says that no changed file made it build", () => {
    expect(preview("fix/something", ["README.md"]).reason).toBe(
      "no changed file is part of the Playground's build",
    );
  });

  it("says which file made it build", () => {
    expect(
      preview("fix/something", ["README.md", "packages/types/index.ts"]).reason,
    ).toContain("packages/types/index.ts");
  });

  it("says which branch made it skip", () => {
    expect(
      preview("renovate/lock-file-maintenance", ["pnpm-lock.yaml"]).reason,
    ).toContain("renovate/lock-file-maintenance");
  });
});

describe("ignore", () => {
  const github = () => nock("https://api.github.com");
  const pulls = "/repos/SimonS/tdee-plaything/pulls";
  const env = { CONTEXT: "deploy-preview", REVIEW_ID: "7" };
  const changed = (...filenames) => filenames.map((filename) => ({ filename }));
  const pullOn = (ref, files, scope = github()) =>
    scope
      .get(`${pulls}/7`)
      .reply(200, { head: { ref } })
      .get(`${pulls}/7/files`)
      .query({ per_page: 100 })
      .reply(200, files);

  beforeAll(() => nock.disableNetConnect());
  afterAll(() => nock.enableNetConnect());
  beforeEach(() => vi.spyOn(console, "log").mockImplementation(() => {}));
  afterEach(() => {
    nock.cleanAll();
    vi.restoreAllMocks();
  });

  it.each(["branch-deploy", "a-new-context"])(
    "builds a %s deploy without asking GitHub",
    async (context) => {
      expect(await ignore({ ...env, CONTEXT: context })).toEqual({
        build: true,
        reason: `${context} deploys always build`,
      });
    },
  );

  it("builds a preview without asking GitHub when REVIEW_ID is unset", async () => {
    expect(await ignore({ CONTEXT: "deploy-preview" })).toEqual({
      build: true,
      reason: "REVIEW_ID is unset",
    });
  });

  it("decides on the PR's head branch", async () => {
    pullOn("renovate/plugin", changed("packages/types/index.ts"));
    expect((await ignore(env)).build).toBe(false);
  });

  it("decides on the PR's changed files", async () => {
    pullOn("fix/something", changed("README.md", "packages/types/index.ts"));
    expect(await ignore(env)).toEqual(
      decide({
        branch: "fix/something",
        files: ["README.md", "packages/types/index.ts"],
      }),
    );
  });

  it("skips a preview of a PR with 99 files outside the Playground", async () => {
    pullOn("fix/something", changed(...Array(99).fill("README.md")));
    expect((await ignore(env)).build).toBe(false);
  });

  it("builds a preview of a PR with 100 or more files", async () => {
    pullOn("fix/something", changed(...Array(100).fill("README.md")));
    expect((await ignore(env)).build).toBe(true);
  });

  it("builds a preview when GitHub answers with an error", async () => {
    github()
      .get(`${pulls}/7`)
      .reply(200, { head: { ref: "fix/something" } })
      .get(`${pulls}/7/files`)
      .query({ per_page: 100 })
      .reply(502, []);
    expect((await ignore(env)).build).toBe(true);
  });

  it("sends GITHUB_TOKEN to GitHub when it is set", async () => {
    pullOn(
      "fix/something",
      changed("README.md"),
      nock("https://api.github.com", {
        reqheaders: { authorization: "Bearer a-token" },
      }),
    );
    expect((await ignore({ ...env, GITHUB_TOKEN: "a-token" })).build).toBe(
      false,
    );
  });

  it("tells GitHub's API who is asking and which format it wants", async () => {
    pullOn(
      "fix/something",
      changed("README.md"),
      nock("https://api.github.com", {
        reqheaders: {
          accept: "application/vnd.github+json",
          "user-agent": "netlify-ignore",
        },
      }),
    );
    expect((await ignore(env)).build).toBe(false);
  });

  it("sends no token to GitHub when GITHUB_TOKEN is unset", async () => {
    pullOn(
      "fix/something",
      changed("README.md"),
      nock("https://api.github.com", { badheaders: ["authorization"] }),
    );
    expect((await ignore(env)).build).toBe(false);
  });

  describe("in production", () => {
    const production = {
      CONTEXT: "production",
      CACHED_COMMIT_REF: "aaa111",
      COMMIT_REF: "bbb222",
    };
    const compare = "/repos/SimonS/tdee-plaything/compare/aaa111...bbb222";
    const compared = (files, status = "ahead", scope = github()) =>
      scope.get(compare).reply(200, { status, files });

    it("skips a push that changes no Playground file, naming the commits", async () => {
      compared(changed("packages/bdt-cdk/lib/stack.ts", "docs/notes.md"));
      const { build, reason } = await ignore(production);
      expect(build).toBe(false);
      expect(reason).toContain("aaa111...bbb222");
    });

    it("builds when the changes since the last build include a Playground file, naming both", async () => {
      compared(changed("docs/notes.md", "packages/types/index.ts"));
      const { build, reason } = await ignore(production);
      expect(build).toBe(true);
      expect(reason).toContain("aaa111...bbb222");
      expect(reason).toContain("packages/types/index.ts");
    });

    it.each([
      ["out of", "packages/types/a.ts", "docs/a.ts"],
      ["into", "docs/a.ts", "packages/types/a.ts"],
    ])("builds when a file moved %s the Playground", async (_, from, to) => {
      compared([{ filename: to, previous_filename: from }]);
      expect((await ignore(production)).build).toBe(true);
    });

    it.each(["aaa111", "bbb222"])(
      "builds %s for a build hook without asking GitHub, naming the hook",
      async (commit) => {
        expect(
          await ignore({
            ...production,
            COMMIT_REF: commit,
            INCOMING_HOOK_TITLE: "Daily",
          }),
        ).toEqual({ build: true, reason: "the build hook Daily triggered it" });
      },
    );

    it("builds the same commit again without asking GitHub", async () => {
      expect(await ignore({ ...production, COMMIT_REF: "aaa111" })).toEqual({
        build: true,
        reason: "aaa111 is also the last commit built",
      });
    });

    it("builds without asking GitHub when CACHED_COMMIT_REF is unset", async () => {
      expect(
        await ignore({ CONTEXT: "production", COMMIT_REF: "bbb222" }),
      ).toEqual({ build: true, reason: "CACHED_COMMIT_REF is unset" });
    });

    it("builds when GitHub answers with an error, saying which", async () => {
      github().get(compare).reply(404, {});
      const { build, reason } = await ignore(production);
      expect(build).toBe(true);
      expect(reason).toContain("aaa111...bbb222");
      expect(reason).toContain("answered 404");
    });

    it.each(["behind", "diverged"])(
      "builds when the commit is %s the last one built",
      async (status) => {
        compared(changed("README.md"), status);
        const { build, reason } = await ignore(production);
        expect(build).toBe(true);
        expect(reason).toContain(status);
      },
    );

    it("skips a push of 299 files outside the Playground", async () => {
      compared(changed(...Array(299).fill("README.md")));
      expect((await ignore(production)).build).toBe(false);
    });

    it("builds a push of 300 files, where GitHub's list stops", async () => {
      compared(changed(...Array(300).fill("README.md")));
      const { build, reason } = await ignore(production);
      expect(build).toBe(true);
      expect(reason).toContain("300 files");
    });

    it("sends GITHUB_TOKEN to GitHub when it is set", async () => {
      compared(
        changed("README.md"),
        "ahead",
        nock("https://api.github.com", {
          reqheaders: { authorization: "Bearer a-token" },
        }),
      );
      expect(
        (await ignore({ ...production, GITHUB_TOKEN: "a-token" })).build,
      ).toBe(false);
    });
  });

  describe("as Netlify's ignore command", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      process.exitCode = undefined;
    });

    it.each([
      ["README.md", 0, "skipping: no changed file is"],
      ["packages/types/index.ts", 1, "building: packages/types/index.ts is"],
    ])(
      "for a change to %s, sets exit code %i and logs why",
      async (file, exitCode, log) => {
        vi.stubEnv("CONTEXT", env.CONTEXT);
        vi.stubEnv("REVIEW_ID", env.REVIEW_ID);
        pullOn("fix/something", changed(file));
        await main();
        expect(process.exitCode).toBe(exitCode);
        expect(console.log).toHaveBeenCalledWith(
          `netlify-ignore: ${log} part of the Playground's build`,
        );
      },
    );

    it("runs when node is given the script", () => {
      const { status, stdout } = spawnSync(
        process.execPath,
        ["scripts/netlify-ignore.js"],
        { env: { CONTEXT: "branch-deploy" }, encoding: "utf8" },
      );
      expect(status).toBe(1);
      expect(stdout).toBe(
        "netlify-ignore: building: branch-deploy deploys always build\n",
      );
    });
  });
});
