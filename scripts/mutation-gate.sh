#!/bin/bash
# Pre-push: mutation-test the source files each pushed branch changes against the remote's
# master, bar packages/types, which holds only types that no test imports. The push fails
# unless every mutant is killed, timed out or Ignored (stryker.config.mjs breaks below 100%).
# The scope is the branch's own files, which Stryker's --incremental can't give: it reruns
# against a stored whole-repo report.
# Stryker mutates the working tree, so the pushed commit must be the checked-out HEAD with
# those files committed. The diff is against <remote>/master as last fetched; a stale copy
# adds master's newer files to the run. MUTATION_GATE_MUTATE replaces the mutate command;
# the comma-separated files are its last argument.
set -euo pipefail

remote=${1:-origin}
read -ra mutate <<<"${MUTATION_GATE_MUTATE:-pnpm mutate --mutate}"
no_commit=0000000000000000000000000000000000000000
head=$(git rev-parse HEAD)
files=""

while read -r _ local_sha remote_ref _; do
  [ "$local_sha" = "$no_commit" ] && continue
  case "$remote_ref" in refs/heads/*) ;; *) continue ;; esac

  if ! git rev-parse --verify --quiet "$remote/master^{commit}" >/dev/null; then
    echo "mutation-gate: $remote/master isn't known here; run git fetch $remote and push again." >&2
    exit 1
  fi
  base=$(git merge-base "$remote/master" "$local_sha")
  changed=()
  while IFS= read -r file; do changed+=("$file"); done < <(
    git diff --name-only --diff-filter=d "$base" "$local_sha" -- \
      ':(glob)packages/*/src/**/*.ts' ':(glob)packages/*/src/**/*.tsx' \
      ':(glob)packages/*/lambda/**/*.ts' ':(glob)packages/*/lib/**/*.ts' \
      ':(glob)scripts/**/*.js' \
      ':(exclude,glob)**/*.test.*' ':(exclude,glob)**/*.spec.*' \
      ':(exclude,glob)**/*.integration.*' ':(exclude,glob)**/*.stories.*' \
      ':(exclude,glob)**/*.d.ts' ':(exclude,glob)**/test-support/**' \
      ':(exclude,glob)packages/types/**'
  )
  [ "${#changed[@]}" -gt 0 ] || continue

  if [ "$local_sha" != "$head" ]; then
    echo "mutation-gate: Stryker tests the working tree; check out ${remote_ref#refs/heads/} and push again." >&2
    exit 1
  fi
  if [ -n "$(git --literal-pathspecs status --porcelain -- "${changed[@]}")" ]; then
    echo "mutation-gate: these files have uncommitted changes; commit or stash them and push again:" >&2
    printf '%s\n' "${changed[@]}" >&2
    exit 1
  fi
  files="$files$(printf '%s\n' "${changed[@]}")"$'\n'
done

[ -n "$files" ] || exit 0
list=$(printf '%s' "$files" | sort -u | paste -sd, -)
echo "mutation-gate: mutating $list" >&2
"${mutate[@]}" "$list"
