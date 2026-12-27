# shellcheck shell=bash
# Sourced by mutation-gate.sh and .claude/hooks/mutation-reminder.sh, so both mutate the same files.
# changed_source lists the source files a `git diff` of its arguments changes, bar deleted ones and
# packages/types, which holds only types that no test imports. stryker_patterns
# writes each bracket in a name as ?, since Stryker reads brackets as a pattern. mutate_list joins the
# patterns into the argument of `pnpm mutate --mutate`.
changed_source() {
  git diff --name-only --diff-filter=d "$@" -- \
    ':(glob)packages/*/src/**/*.ts' ':(glob)packages/*/src/**/*.tsx' \
    ':(glob)packages/*/lambda/**/*.ts' ':(glob)packages/*/lib/**/*.ts' \
    ':(glob)scripts/**/*.js' \
    ':(exclude,glob)**/*.test.*' ':(exclude,glob)**/*.spec.*' \
    ':(exclude,glob)**/*.integration.*' ':(exclude,glob)**/*.stories.*' \
    ':(exclude,glob)**/*.d.ts' ':(exclude,glob)**/test-support/**' \
    ':(exclude,glob)packages/types/**'
}

stryker_patterns() {
  tr '[]' '??'
}

mutate_list() {
  stryker_patterns | paste -sd, -
}
