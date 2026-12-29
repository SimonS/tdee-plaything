#!/bin/bash
# After a test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
# The mutate command takes the files the push gate would (scripts/mutated-files.sh). Stryker can't
# mutate the plugin's PHP, so the reminder asks for mutants picked by hand. It leaves out files the
# command itself mutated whole, and stays quiet while the changed source is the same as when it last
# looked (kept in .git/mutation-reminder-last). Known limits: it reads the command's text, so it
# can't tell that the mutants never ran, or that a file was edited after they did; it only knows the
# form pnpm mutate --mutate <files>; and a change to one file brings back the others.
# shellcheck source=/dev/null
. "$(dirname "$0")/../../scripts/mutated-files.sh"

input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?(test|verify)|vitest|bin/test-docker\.sh' || exit 0

mutable=$(changed_source HEAD)
plugin=$(git diff --name-only --diff-filter=d HEAD -- \
  ':(glob)packages/bdt-customisations/*.php' ':(glob)packages/bdt-customisations/lib/**/*.php')
[ -n "$mutable$plugin" ] || exit 0

last_seen="$(git rev-parse --git-dir)/mutation-reminder-last"
diff_id=$(printf '%s\n' "$mutable" "$plugin" | xargs git diff HEAD -- | git hash-object --stdin)
[ "$diff_id" = "$(cat "$last_seen" 2>/dev/null)" ] && exit 0
echo "$diff_id" > "$last_seen"

mutated=$(echo "$cmd" | tr -d "\"'" | grep -oE 'pnpm mutate --mutate [^[:space:];&|]+' | awk '{ print $NF }' | tr ',' '\n')
unmutated=$(while IFS= read -r file; do
  echo "$mutated" | grep -qxF -- "$(echo "$file" | stryker_patterns)" || echo "$file"
done <<<"$mutable")
remaining=$(printf '%s\n' "$unmutated" "$plugin" | grep .)
[ -n "$remaining" ] || exit 0

reminder="Once the tests pass, apply the mutation-testing skill to verify test quality for these changed source files:
$remaining"

if [ -n "$plugin" ]; then
  reminder="$reminder
Stryker doesn't cover the PHP: list mutants of its changed lines as replacements, write their patches with packages/bdt-customisations/bin/write-mutants.mjs <mutants-dir>, and run them with packages/bdt-customisations/bin/mutate-docker.sh <mutants-dir>."
fi

if [ -n "$unmutated" ]; then
  reminder="$reminder
Mutate them with Stryker:
pnpm mutate --mutate $(echo "$unmutated" | mutate_list)"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
