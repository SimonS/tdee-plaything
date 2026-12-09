import { decide } from "./netlify-ignore";

const preview = (branch, files) =>
  decide({ context: "deploy-preview", branch, files });

describe("decide", () => {
  it.each(["production", "branch-deploy"])(
    "builds a %s deploy whatever changed",
    (context) => {
      expect(
        decide({ context, branch: "renovate/tooling", files: ["README.md"] })
          .build,
      ).toBe(true);
    },
  );

  it.each(["renovate/writers", "renovate/plugin", "renovate/tooling"])(
    "skips a preview of %s",
    (branch) => {
      expect(preview(branch, ["pnpm-lock.yaml"]).build).toBe(false);
    },
  );

  it.each([
    "renovate/playground",
    "renovate/lock-file-maintenance",
    "renovate/security",
    "renovate/major-astro",
    "renovate/writers-major",
  ])("builds a preview of %s", (branch) => {
    expect(preview(branch, ["pnpm-lock.yaml"]).build).toBe(true);
  });

  it.each([
    "packages/bdt-astro/src/pages/index.astro",
    "packages/bdt-components/src/Chart.tsx",
    "packages/film-fetcher/src/getFilms.ts",
    "packages/types/index.ts",
    "packages/data-wranglers/src/index.ts",
    "netlify.toml",
    "pnpm-lock.yaml",
    "package.json",
    "pnpm-workspace.yaml",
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
    [["docs/packages/types/notes.md"]],
  ])("skips a preview of a PR that changes only %j", (files) => {
    expect(preview("fix/something", files).build).toBe(false);
  });

  it("builds a preview when the changed files are unknown", () => {
    expect(preview("fix/something", null).build).toBe(true);
  });

  it("says which file made it build", () => {
    expect(
      preview("fix/something", ["README.md", "packages/types/index.ts"]).reason,
    ).toContain("packages/types/index.ts");
  });

  it("says why it skipped", () => {
    expect(preview("renovate/plugin", ["pnpm-lock.yaml"]).reason).toContain(
      "renovate/plugin",
    );
  });
});
