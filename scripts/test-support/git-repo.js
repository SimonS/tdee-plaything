import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const gitRepo = (repo) => {
  mkdirSync(repo, { recursive: true });

  return {
    git: (...args) =>
      execFileSync(
        "git",
        ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
        { cwd: repo, encoding: "utf8" },
      ).trim(),
    write: (path, content = "changed\n") => {
      mkdirSync(join(repo, dirname(path)), { recursive: true });
      writeFileSync(join(repo, path), content);
    },
  };
};
