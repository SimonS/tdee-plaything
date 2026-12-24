import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const hook = join(import.meta.dirname, "lint-on-edit.sh");
const plugin = join(import.meta.dirname, "../../packages/bdt-customisations");

let bin;

const stubDocker = ({ info = 0, run, output = "" }) =>
  writeFileSync(
    join(bin, "docker"),
    `#!/bin/bash\n[ "$1" = info ] && exit ${info}\necho "${output}" "$@"\nexit ${run}\n`,
    { mode: 0o755 },
  );

const editPluginFile = () => {
  const { status, stderr } = spawnSync(hook, {
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    input: JSON.stringify({
      tool_input: { file_path: join(plugin, "lib/register-films.php") },
    }),
  });
  return { status, stderr };
};

beforeEach(() => {
  bin = mkdtempSync(join(tmpdir(), "lint-on-edit-"));
});

afterEach(() => {
  rmSync(bin, { recursive: true, force: true });
});

describe("lint-on-edit.sh on the plugin's PHP", () => {
  it.each([
    ["errors", 1],
    ["fixable errors", 2],
  ])("hands %s in the edited file back to Claude", (_, run) => {
    stubDocker({ run, output: "FOUND 1 ERROR" });

    const { status, stderr } = editPluginFile();

    expect(status).toBe(2);
    expect(stderr).toContain("FOUND 1 ERROR");
    expect(stderr).toContain("lib/register-films.php");
  });

  it("stays quiet when the file is clean", () => {
    stubDocker({ run: 0 });

    expect(editPluginFile()).toEqual({ status: 0, stderr: "" });
  });

  it("stays quiet when Docker isn't running", () => {
    stubDocker({ info: 1, run: 1, output: "failed to connect" });

    expect(editPluginFile()).toEqual({ status: 0, stderr: "" });
  });

  it("stays quiet when vendor/ is missing", () => {
    stubDocker({ run: 127, output: "vendor/bin/phpcs: no such file" });

    expect(editPluginFile()).toEqual({ status: 0, stderr: "" });
  });
});
