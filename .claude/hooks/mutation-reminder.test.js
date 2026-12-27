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

const seededFiles = [
  "packages/bdt-cdk/lambda/limits.ts",
  "packages/bdt-cdk/lib/stack.ts",
  "packages/bdt-cdk/test/vitest-setup.ts",
  "packages/bdt-cdk/test/stack.test.ts",
  "packages/wp-fetcher/src/getPosts.ts",
  "packages/bdt-components/src/dates/published-date.tsx",
  "packages/bdt-components/src/test-support/vitest-setup.ts",
  "packages/bdt-components/src/media/films.module.css.d.ts",
  "packages/bdt-components/src/media/films.stories.tsx",
  "packages/types/src/bdt.ts",
  "packages/bdt-cdk/bin/app.ts",
  "packages/bdt-astro/src/pages/films/day/[day].json.ts",
  "scripts/netlify-ignore.js",
  "scripts/netlify-ignore.test.js",
  "scripts/mutation-gate.sh",
  "packages/bdt-customisations/lib/register-films.php",
  "packages/bdt-customisations/tests/test-films.php",
];

const change = (...paths) => paths.forEach((path) => write(path, "changed\n"));

const runHook = (command) =>
  execFileSync(hook, {
    cwd: repo,
    encoding: "utf8",
    input: JSON.stringify({
      tool_name: "Bash",
      tool_input: { command },
      tool_response: {
        stdout: "Tests  1 passed (1)",
        stderr: "",
        interrupted: false,
        isImage: false,
      },
    }),
  });

const reminderFrom = (output) => {
  const { hookSpecificOutput } = JSON.parse(output);
  expect(hookSpecificOutput.hookEventName).toBe("PostToolUse");
  return hookSpecificOutput.additionalContext;
};

const mutateCommandFrom = (output) =>
  reminderFrom(output).trimEnd().split("\n").at(-1);

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "mutation-reminder-"));
  git("init", "-q");
  seededFiles.forEach((path) => write(path, "original\n"));
  git("add", ".");
  git("commit", "-q", "-m", "initial");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("mutation-reminder.sh", () => {
  it("gives Claude the changed source files and the mutate command for them", () => {
    change(
      "packages/bdt-cdk/lambda/limits.ts",
      "packages/bdt-cdk/lib/stack.ts",
      "packages/bdt-cdk/test/vitest-setup.ts",
      "packages/bdt-cdk/test/stack.test.ts",
    );

    const output = runHook("pnpm --filter @tdee/bdt-cdk test");
    const reminder = reminderFrom(output);

    expect(reminder).toContain("packages/bdt-cdk/lambda/limits.ts");
    expect(reminder).not.toContain("stack.test.ts");
    expect(mutateCommandFrom(output)).toBe(
      "pnpm mutate --mutate packages/bdt-cdk/lambda/limits.ts,packages/bdt-cdk/lib/stack.ts",
    );
  });

  it("names one mutate command for changed source files across packages", () => {
    change(
      "packages/bdt-cdk/lambda/limits.ts",
      "packages/wp-fetcher/src/getPosts.ts",
      "packages/bdt-components/src/dates/published-date.tsx",
    );

    expect(mutateCommandFrom(runHook("pnpm test"))).toBe(
      "pnpm mutate --mutate packages/bdt-cdk/lambda/limits.ts,packages/bdt-components/src/dates/published-date.tsx,packages/wp-fetcher/src/getPosts.ts",
    );
  });

  it("names a changed script in the mutate command", () => {
    change("scripts/netlify-ignore.js");

    expect(mutateCommandFrom(runHook("pnpm test"))).toBe(
      "pnpm mutate --mutate scripts/netlify-ignore.js",
    );
  });

  it("names one mutate command for a changed script and package file", () => {
    change("scripts/netlify-ignore.js", "packages/wp-fetcher/src/getPosts.ts");

    expect(mutateCommandFrom(runHook("pnpm test"))).toBe(
      "pnpm mutate --mutate packages/wp-fetcher/src/getPosts.ts,scripts/netlify-ignore.js",
    );
  });

  it("stays silent when only script tests and shell scripts changed", () => {
    change("scripts/netlify-ignore.test.js", "scripts/mutation-gate.sh");

    expect(runHook("pnpm test")).toBe("");
  });

  it.each(["pnpm test", "pnpm verify", "pnpm vitest run packages/wp-fetcher"])(
    "reminds after %s",
    (command) => {
      change("packages/wp-fetcher/src/getPosts.ts");

      expect(reminderFrom(runHook(command))).toContain(
        "packages/wp-fetcher/src/getPosts.ts",
      );
    },
  );

  it.each([
    "packages/bdt-customisations/bin/test-docker.sh",
    "cd packages/bdt-customisations && bin/test-docker.sh --filter test_films",
  ])(
    "asks for hand-made mutants of changed plugin source after %s",
    (command) => {
      change(
        "packages/bdt-customisations/lib/register-films.php",
        "packages/bdt-customisations/tests/test-films.php",
      );

      const reminder = reminderFrom(runHook(command));

      expect(reminder).toContain(
        "packages/bdt-customisations/lib/register-films.php",
      );
      expect(reminder).not.toContain("test-films.php");
      expect(reminder).toContain("by hand");
      expect(reminder).not.toContain("pnpm mutate");
    },
  );

  it("keeps plugin source out of the mutate command", () => {
    change(
      "packages/bdt-customisations/lib/register-films.php",
      "packages/wp-fetcher/src/getPosts.ts",
    );

    const output = runHook("pnpm test");

    expect(reminderFrom(output)).toContain("by hand");
    expect(mutateCommandFrom(output)).toBe(
      "pnpm mutate --mutate packages/wp-fetcher/src/getPosts.ts",
    );
  });

  it("asks for no hand-made mutants when no plugin source changed", () => {
    change("packages/wp-fetcher/src/getPosts.ts");

    expect(reminderFrom(runHook("pnpm test"))).not.toContain("by hand");
  });

  it("stays silent when only plugin tests changed", () => {
    change("packages/bdt-customisations/tests/test-films.php");

    expect(runHook("bin/test-docker.sh")).toBe("");
  });

  it("names a file with brackets by a pattern Stryker matches", () => {
    change("packages/bdt-astro/src/pages/films/day/[day].json.ts");

    expect(mutateCommandFrom(runHook("pnpm test"))).toBe(
      "pnpm mutate --mutate packages/bdt-astro/src/pages/films/day/?day?.json.ts",
    );
  });

  it("stays silent when only files the push gate leaves out changed", () => {
    change(
      "packages/bdt-cdk/test/vitest-setup.ts",
      "packages/bdt-components/src/test-support/vitest-setup.ts",
      "packages/bdt-components/src/media/films.module.css.d.ts",
      "packages/bdt-components/src/media/films.stories.tsx",
      "packages/types/src/bdt.ts",
      "packages/bdt-cdk/bin/app.ts",
    );

    expect(runHook("pnpm test")).toBe("");
  });

  it("stays silent after a command that isn't a test run", () => {
    change("packages/bdt-cdk/lambda/limits.ts");

    expect(runHook("pnpm typecheck")).toBe("");
  });

  it("stays silent when only test files changed", () => {
    change("packages/bdt-cdk/test/stack.test.ts");

    expect(runHook("pnpm test")).toBe("");
  });

  it("leaves deleted source files out of the mutate command", () => {
    git("rm", "-q", "packages/bdt-cdk/lib/stack.ts");
    change("packages/bdt-cdk/lambda/limits.ts");

    const output = runHook("pnpm test");

    expect(reminderFrom(output)).not.toContain("stack.ts");
    expect(mutateCommandFrom(output)).toBe(
      "pnpm mutate --mutate packages/bdt-cdk/lambda/limits.ts",
    );
  });

  it("stays silent when the only changed source files were deleted", () => {
    git("rm", "-q", "packages/bdt-cdk/lib/stack.ts");

    expect(runHook("pnpm test")).toBe("");
  });

  it("stays silent when the source changes are those it last reminded about", () => {
    change("packages/bdt-cdk/lambda/limits.ts");
    runHook("pnpm test");

    expect(runHook("pnpm test")).toBe("");
  });

  it.each([
    "pnpm test && pnpm mutate --mutate scripts/netlify-ignore.js,packages/wp-fetcher/src/getPosts.ts > mutate.log",
    'pnpm test; pnpm mutate --mutate "scripts/netlify-ignore.js,packages/wp-fetcher/src/getPosts.ts"',
    "pnpm test\npnpm mutate --mutate scripts/netlify-ignore.js; pnpm mutate --mutate packages/wp-fetcher/src/getPosts.ts",
  ])("stays silent when %j mutated every changed source file", (command) => {
    change("scripts/netlify-ignore.js", "packages/wp-fetcher/src/getPosts.ts");

    expect(runHook(command)).toBe("");
  });

  it("stays silent on later test runs of source files a command mutated", () => {
    change("scripts/netlify-ignore.js");
    runHook("pnpm test; pnpm mutate --mutate scripts/netlify-ignore.js");

    expect(runHook("pnpm test")).toBe("");
  });

  it("names only the changed source files the command didn't mutate", () => {
    change("scripts/netlify-ignore.js", "packages/wp-fetcher/src/getPosts.ts");

    const output = runHook(
      "pnpm test && pnpm mutate --mutate scripts/netlify-ignore.js",
    );

    expect(reminderFrom(output)).not.toContain("netlify-ignore.js");
    expect(mutateCommandFrom(output)).toBe(
      "pnpm mutate --mutate packages/wp-fetcher/src/getPosts.ts",
    );
  });

  it.each([
    "pnpm test; pnpm mutate --mutate scripts/netlify-ignore.js:1-9",
    "cat scripts/netlify-ignore.js; pnpm test; pnpm mutate --mutate packages/wp-fetcher/src/getPosts.ts",
  ])("reminds when %j didn't mutate the whole changed file", (command) => {
    change("scripts/netlify-ignore.js");

    expect(mutateCommandFrom(runHook(command))).toBe(
      "pnpm mutate --mutate scripts/netlify-ignore.js",
    );
  });

  it("stays silent when the command gave a file with brackets by its pattern", () => {
    change("packages/bdt-astro/src/pages/films/day/[day].json.ts");

    expect(
      runHook(
        "pnpm test; pnpm mutate --mutate 'packages/bdt-astro/src/pages/films/day/?day?.json.ts'",
      ),
    ).toBe("");
  });

  it("reminds when the command gave a file with brackets by its name, which Stryker can't match", () => {
    change("packages/bdt-astro/src/pages/films/day/[day].json.ts");

    expect(
      mutateCommandFrom(
        runHook(
          "pnpm test; pnpm mutate --mutate 'packages/bdt-astro/src/pages/films/day/[day].json.ts'",
        ),
      ),
    ).toBe(
      "pnpm mutate --mutate packages/bdt-astro/src/pages/films/day/?day?.json.ts",
    );
  });

  it("asks only for hand-made mutants of plugin source when the command mutated the rest", () => {
    change(
      "packages/bdt-customisations/lib/register-films.php",
      "scripts/netlify-ignore.js",
    );

    const reminder = reminderFrom(
      runHook("pnpm test; pnpm mutate --mutate scripts/netlify-ignore.js"),
    );

    expect(reminder).toContain("by hand");
    expect(reminder).not.toContain("netlify-ignore.js");
  });

  it("reminds again once a source file it named changes again", () => {
    change("packages/bdt-cdk/lambda/limits.ts");
    runHook("pnpm test");
    write("packages/bdt-cdk/lambda/limits.ts", "changed again\n");

    expect(reminderFrom(runHook("pnpm test"))).toContain(
      "packages/bdt-cdk/lambda/limits.ts",
    );
  });

  it("reminds again once a source file with brackets in its name changes again", () => {
    const dayPage = "packages/bdt-astro/src/pages/films/day/[day].json.ts";
    change(dayPage);
    runHook("pnpm test");
    write(dayPage, "changed again\n");

    expect(reminderFrom(runHook("pnpm test"))).toContain(dayPage);
  });
});
