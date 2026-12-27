# shellcheck shell=bash
# Sourced by mutation-gate.sh and .claude/hooks/mutation-reminder.sh, so both mutate the same files.
# changed_source lists the source files a `git diff` of its arguments changes, bar deleted ones and
# packages/types, which holds only types that no test imports. mutate_list turns that list into the
# argument of `pnpm mutate --mutate`; Stryker reads brackets in a name as a pattern, so each becomes ?.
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

mutate_list() {
  tr '[]' '??' | paste -sd, -
}
