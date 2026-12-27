import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gitRepo } from "./test-support/git-repo.js";

const gate = join(import.meta.dirname, "mutation-gate.sh");
const noCommit = "0".repeat(40);

let root;
let repo;
let mutated;
let git;
let write;

const commit = (...paths) => {
  paths.forEach((path) => write(path));
  git("add", "-A");
  git("commit", "-q", "-m", "change");
};

const push = ({
  localRef = "refs/heads/feature",
  remoteRef = "refs/heads/feature",
  sha = git("rev-parse", "HEAD"),
  mutateExit = 0,
} = {}) =>
  spawnSync(gate, ["origin", join(root, "origin.git")], {
    cwd: repo,
    encoding: "utf8",
    input: `${localRef} ${sha} ${remoteRef} ${noCommit}\n`,
    env: {
      ...process.env,
      MUTATION_GATE_MUTATE: join(root, "mutate-stub.sh"),
      STUB_RECORD: mutated,
      STUB_EXIT: String(mutateExit),
    },
  });

const mutatedFiles = () =>
  existsSync(mutated) ? readFileSync(mutated, "utf8").trim() : undefined;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "mutation-gate-"));
  repo = join(root, "work");
  mutated = join(root, "mutated");
  writeFileSync(
    join(root, "mutate-stub.sh"),
    '#!/bin/bash\necho "$@" > "$STUB_RECORD"\nexit "$STUB_EXIT"\n',
  );
  chmodSync(join(root, "mutate-stub.sh"), 0o755);
  execFileSync("git", [
    "init",
    "-q",
    "--bare",
    "-b",
    "master",
    join(root, "origin.git"),
  ]);
  ({ git, write } = gitRepo(repo));
  git("init", "-q", "-b", "master");
  git("remote", "add", "origin", join(root, "origin.git"));
  [
    "packages/wp-fetcher/src/getPosts.ts",
    "packages/bdt-cdk/lib/stack.ts",
  ].forEach((path) => write(path, "original\n"));
  git("add", "-A");
  git("commit", "-q", "-m", "initial");
  git("push", "-q", "origin", "master");
  git("fetch", "-q", "origin");
  git("switch", "-q", "-c", "feature");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("mutation-gate.sh", () => {
  it("mutates the source files the pushed branch changes against the remote's master", () => {
    commit(
      "packages/wp-fetcher/src/getPosts.ts",
      "packages/bdt-cdk/lambda/limits.ts",
      "packages/bdt-components/src/masthead/masthead.tsx",
      "packages/bdt-components/src/masthead/masthead.test.tsx",
      "packages/bdt-components/src/masthead/masthead.stories.tsx",
      "packages/wp-fetcher/src/getPosts.spec.ts",
      "packages/wp-fetcher/src/getPosts.integration.ts",
      "packages/bdt-components/src/test-support/vitest-setup.ts",
      "packages/bdt-components/src/media/films.module.css.d.ts",
      "packages/bdt-cdk/bin/app.ts",
      "scripts/netlify-ignore.js",
    );

    const result = push();

    expect(result.status).toBe(0);
    expect(mutatedFiles()).toBe(
      "packages/bdt-cdk/lambda/limits.ts,packages/bdt-components/src/masthead/masthead.tsx,packages/wp-fetcher/src/getPosts.ts,scripts/netlify-ignore.js",
    );
  });

  it("names a file with brackets by a pattern Stryker matches", () => {
    commit("packages/bdt-astro/src/pages/films/day/[day].json.ts");

    push();

    expect(mutatedFiles()).toBe(
      "packages/bdt-astro/src/pages/films/day/?day?.json.ts",
    );
  });

  it.each([
    [["scripts/netlify-ignore.test.js", "scripts/mutation-gate.sh"]],
    [["packages/bdt-components/src/masthead/masthead.test.tsx"]],
    [["packages/types/src/bdt.ts"]],
  ])("lets a push that changes only %j through without mutating", (paths) => {
    commit(...paths);

    expect(push().status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });

  it("fails the push when git can't list the changed files", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");
    git("config", "diff.orderFile", "missing-order-file");

    expect(push().status).not.toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });

  it("leaves deleted source files out", () => {
    git("rm", "-q", "packages/bdt-cdk/lib/stack.ts");
    commit("packages/wp-fetcher/src/getPosts.ts");

    push();

    expect(mutatedFiles()).toBe("packages/wp-fetcher/src/getPosts.ts");
  });

  it("fails the push when the mutation run fails", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");

    expect(push({ mutateExit: 1 }).status).not.toBe(0);
  });

  it("refuses a pushed commit that isn't the checked-out one, without mutating", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");
    const pushed = git("rev-parse", "HEAD");
    git("switch", "-q", "master");

    const result = push({ sha: pushed });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("check out");
    expect(mutatedFiles()).toBeUndefined();
  });

  it("lets through a commit that isn't the checked-out one when it changes no source file", () => {
    commit("README.md");
    const pushed = git("rev-parse", "HEAD");
    git("switch", "-q", "master");

    expect(push({ sha: pushed }).status).toBe(0);
  });

  it("refuses when a file to mutate has uncommitted changes, without mutating", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");
    write("packages/wp-fetcher/src/getPosts.ts", "uncommitted\n");

    const result = push();

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("uncommitted");
    expect(mutatedFiles()).toBeUndefined();
  });

  it("mutates once for two branches at the same commit", () => {
    commit(
      "packages/wp-fetcher/src/getPosts.ts",
      "packages/bdt-cdk/lib/stack.ts",
    );
    const sha = git("rev-parse", "HEAD");

    push({
      remoteRef: `refs/heads/feature ${noCommit}\nrefs/heads/copy ${sha} refs/heads/copy`,
    });

    expect(mutatedFiles()).toBe(
      "packages/bdt-cdk/lib/stack.ts,packages/wp-fetcher/src/getPosts.ts",
    );
  });

  it("mutates a push that names HEAD as its local ref", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");

    push({ localRef: "HEAD" });

    expect(mutatedFiles()).toBe("packages/wp-fetcher/src/getPosts.ts");
  });

  it("refuses an uncommitted file whose name holds brackets, beside a file its pattern would match", () => {
    commit(
      "packages/bdt-astro/src/pages/films/day/[day].json.ts",
      "packages/bdt-astro/src/pages/films/day/d.json.ts",
    );
    write(
      "packages/bdt-astro/src/pages/films/day/[day].json.ts",
      "uncommitted\n",
    );

    const result = push();

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("[day].json.ts");
    expect(mutatedFiles()).toBeUndefined();
  });

  it("refuses, saying to fetch, when the remote's master isn't known locally", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");
    git("update-ref", "-d", "refs/remotes/origin/master");

    const result = push();

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("git fetch origin");
    expect(mutatedFiles()).toBeUndefined();
  });

  it("lets a branch deletion through without mutating", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");

    expect(push({ sha: noCommit }).status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });
});
