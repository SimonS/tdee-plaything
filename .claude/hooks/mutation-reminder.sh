#!/bin/bash
# After a test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
# The mutate command takes the files the push gate would (scripts/mutated-files.sh). Stryker can't
# mutate the plugin's PHP, so the reminder asks for mutants made by hand. It stays quiet while the
# changed source is the same as at its last reminder (kept in .git/mutation-reminder-last), or when
# the command itself mutated every changed file whole.
# shellcheck source=/dev/null
. "$(dirname "$0")/../../scripts/mutated-files.sh"

input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?(test|verify)|vitest|bin/test-docker\.sh' || exit 0

mutable=$(changed_source HEAD)
plugin=$(git diff --name-only --diff-filter=d HEAD -- \
  ':(glob)packages/bdt-customisations/*.php' ':(glob)packages/bdt-customisations/lib/**/*.php')
changed=$(printf '%s\n' "$mutable" "$plugin" | grep .)
[ -n "$changed" ] || exit 0

mutated=$(echo "$cmd" | grep -oE 'pnpm mutate --mutate [^[:space:];&|]+' | awk '{ print $NF }' | tr ',' '\n')
echo "$changed" | grep -qvxF -- "$mutated" || exit 0

last_reminded="$(git rev-parse --git-dir)/mutation-reminder-last"
diff_id=$(echo "$changed" | xargs git diff HEAD -- | git hash-object --stdin)
[ "$diff_id" = "$(cat "$last_reminded" 2>/dev/null)" ] && exit 0
echo "$diff_id" > "$last_reminded"

reminder="Once the tests pass, apply the mutation-testing skill to verify test quality for these changed source files:
$changed"

if [ -n "$plugin" ]; then
  reminder="$reminder
Stryker doesn't cover the PHP: mutate its changed lines by hand, running packages/bdt-customisations/bin/test-docker.sh on each mutant."
fi

if [ -n "$mutable" ]; then
  reminder="$reminder
Mutate them with Stryker:
pnpm mutate --mutate $(echo "$mutable" | mutate_list)"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
