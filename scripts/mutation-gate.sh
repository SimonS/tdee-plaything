#!/bin/bash
# Pre-push: mutation-test the source files each pushed branch changes against the remote's
# master, and fail the push unless every mutant is killed, timed out or Ignored
# (stryker.config.mjs breaks below 100%). Stryker mutates the working tree, so the pushed
# commit must be the checked-out HEAD with those files committed. MUTATION_GATE_MUTATE
# replaces the mutate command; the comma-separated files are its last argument.
set -euo pipefail

remote=${1:-origin}
read -ra mutate <<<"${MUTATION_GATE_MUTATE:-pnpm mutate --mutate}"
no_commit=0000000000000000000000000000000000000000
head=$(git rev-parse HEAD)
files=""

while read -r local_ref local_sha _ _; do
  [ "$local_sha" = "$no_commit" ] && continue
  case "$local_ref" in refs/heads/*) ;; *) continue ;; esac

  base=$(git merge-base "$remote/master" "$local_sha")
  changed=$(git diff --name-only --diff-filter=d "$base" "$local_sha" -- \
    ':(glob)packages/*/src/**/*.ts' ':(glob)packages/*/src/**/*.tsx' \
    ':(glob)packages/*/lambda/**/*.ts' ':(glob)packages/*/lib/**/*.ts' \
    ':(exclude,glob)**/*.test.*' ':(exclude,glob)**/*.spec.*' \
    ':(exclude,glob)**/*.integration.*' ':(exclude,glob)**/*.stories.*' \
    ':(exclude,glob)**/*.d.ts' ':(exclude,glob)**/test-support/**')
  [ -n "$changed" ] || continue

  if [ "$local_sha" != "$head" ]; then
    echo "mutation-gate: Stryker tests the working tree; check out ${local_ref#refs/heads/} and push again." >&2
    exit 1
  fi
  # shellcheck disable=SC2086
  if [ -n "$(git status --porcelain -- $changed)" ]; then
    echo "mutation-gate: these files have uncommitted changes; commit or stash them and push again:" >&2
    echo "$changed" >&2
    exit 1
  fi
  files="$files$changed"$'\n'
done

[ -n "$files" ] || exit 0
list=$(printf '%s' "$files" | sort -u | paste -sd, -)
echo "mutation-gate: mutating $list" >&2
"${mutate[@]}" "$list"
