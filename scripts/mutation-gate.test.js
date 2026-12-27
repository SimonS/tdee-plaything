import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const gate = join(import.meta.dirname, "mutation-gate.sh");
const noCommit = "0".repeat(40);

let root;
let repo;
let mutated;

const git = (...args) =>
  execFileSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd: repo, encoding: "utf8" },
  ).trim();

const write = (path, content = "changed\n") => {
  mkdirSync(join(repo, dirname(path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};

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
  mkdirSync(repo);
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

  it("lets a push through without mutating when only script tests and shell scripts changed", () => {
    commit("scripts/netlify-ignore.test.js", "scripts/mutation-gate.sh");

    expect(push().status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });

  it("names a file with brackets by a pattern Stryker matches", () => {
    commit("packages/bdt-astro/src/pages/films/day/[day].json.ts");

    push();

    expect(mutatedFiles()).toBe(
      "packages/bdt-astro/src/pages/films/day/?day?.json.ts",
    );
  });

  it("leaves deleted source files out", () => {
    git("rm", "-q", "packages/bdt-cdk/lib/stack.ts");
    commit("packages/wp-fetcher/src/getPosts.ts");

    push();

    expect(mutatedFiles()).toBe("packages/wp-fetcher/src/getPosts.ts");
  });

  it("lets the push through without mutating when no source file changed", () => {
    commit("packages/bdt-components/src/masthead/masthead.test.tsx");

    expect(push().status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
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

  it("refuses when a file to mutate has uncommitted changes, without mutating", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");
    write("packages/wp-fetcher/src/getPosts.ts", "uncommitted\n");

    const result = push();

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("uncommitted");
    expect(mutatedFiles()).toBeUndefined();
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

  it("lets a push through without mutating when only shared types changed", () => {
    commit("packages/types/src/bdt.ts");

    expect(push().status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });

  it("lets a branch deletion through without mutating", () => {
    commit("packages/wp-fetcher/src/getPosts.ts");

    expect(push({ sha: noCommit }).status).toBe(0);
    expect(mutatedFiles()).toBeUndefined();
  });
});
