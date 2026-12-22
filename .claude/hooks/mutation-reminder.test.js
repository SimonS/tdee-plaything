import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const hook = join(import.meta.dirname, "mutation-reminder.sh");

let repo;

const git = (...args) =>
  execFileSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd: repo },
  );

const write = (path, content) => {
  mkdirSync(join(repo, dirname(path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};

const committed = [
  "packages/bdt-cdk/lambda/limits.ts",
  "packages/bdt-cdk/lib/stack.ts",
  "packages/bdt-cdk/test/vitest-setup.ts",
  "packages/bdt-cdk/test/stack.test.ts",
  "packages/wp-fetcher/src/getPosts.ts",
];

const change = (...paths) => paths.forEach((path) => write(path, "changed\n"));

const runHook = (command, exitCode = 0) =>
  execFileSync("bash", [hook], {
    cwd: repo,
    encoding: "utf8",
    input: JSON.stringify({
      tool_input: { command },
      tool_response: { exit_code: exitCode },
    }),
  });

const reminderFrom = (output) => {
  const { hookSpecificOutput } = JSON.parse(output);
  expect(hookSpecificOutput.hookEventName).toBe("PostToolUse");
  return hookSpecificOutput.additionalContext;
};

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "mutation-reminder-"));
  git("init", "-q");
  committed.forEach((path) => write(path, "original\n"));
  git("add", ".");
  git("commit", "-q", "-m", "initial");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("mutation-reminder.sh", () => {
  it("gives Claude the changed source files and the mutate command for bdt-cdk's", () => {
    change(
      "packages/bdt-cdk/lambda/limits.ts",
      "packages/bdt-cdk/lib/stack.ts",
      "packages/bdt-cdk/test/vitest-setup.ts",
      "packages/bdt-cdk/test/stack.test.ts",
    );

    const reminder = reminderFrom(runHook("pnpm --filter @tdee/bdt-cdk test"));

    expect(reminder).toContain("packages/bdt-cdk/lambda/limits.ts");
    expect(reminder).not.toContain("stack.test.ts");
    expect(reminder.trimEnd().split("\n").at(-1)).toBe(
      "pnpm --filter @tdee/bdt-cdk mutate --mutate lambda/limits.ts,lib/stack.ts",
    );
  });

  it.each(["pnpm test", "pnpm vitest run packages/wp-fetcher"])(
    "reminds after %s",
    (command) => {
      change("packages/wp-fetcher/src/getPosts.ts");

      expect(reminderFrom(runHook(command))).toContain(
        "packages/wp-fetcher/src/getPosts.ts",
      );
    },
  );

  it("leaves out the mutate command when no bdt-cdk source file changed", () => {
    change(
      "packages/wp-fetcher/src/getPosts.ts",
      "packages/bdt-cdk/test/vitest-setup.ts",
    );

    expect(reminderFrom(runHook("pnpm test"))).not.toContain("mutate");
  });

  it.each([
    ["a failing test run", "pnpm test", 1],
    ["a command that isn't a test run", "pnpm typecheck", 0],
  ])("stays silent after %s", (_description, command, exitCode) => {
    change("packages/bdt-cdk/lambda/limits.ts");

    expect(runHook(command, exitCode)).toBe("");
  });

  it("stays silent when only test files changed", () => {
    change("packages/bdt-cdk/test/stack.test.ts");

    expect(runHook("pnpm test")).toBe("");
  });
});
