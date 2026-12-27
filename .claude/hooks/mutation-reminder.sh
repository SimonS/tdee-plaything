#!/bin/bash
# After a test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
# The mutate command takes every changed .ts or .tsx file in packages/ and .js file in
# scripts/, outside tests, test folders and type declarations. Stryker can't mutate the
# plugin's PHP, so the reminder asks for mutants made by hand. Known limit: the command also takes
# files no test imports, such as packages/types and packages/bdt-cdk/bin; given only those,
# Stryker stops with "No tests were executed". Deleted files are left out, and it stays
# quiet while the changed source is the same as at its last reminder (kept in
# .git/mutation-reminder-last), or when the command itself mutated every changed file whole.
input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?(test|verify)|vitest|bin/test-docker\.sh' || exit 0

changed=$(git diff --name-only --diff-filter=d HEAD -- '*.ts' '*.tsx' ':(glob)scripts/**/*.js' \
  ':(glob)packages/bdt-customisations/*.php' ':(glob)packages/bdt-customisations/lib/**/*.php' 2>/dev/null \
  | grep -v '\.test\.' \
  | grep -v '\.spec\.' \
  | grep -v '\.integration\.')
[ -n "$changed" ] || exit 0

mutated=$(echo "$cmd" | grep -oE 'pnpm mutate --mutate [^[:space:];&|]+' | awk '{ print $NF }' | tr ',' '\n')
echo "$changed" | grep -qvxF -- "$mutated" || exit 0

last_reminded="$(git rev-parse --git-dir)/mutation-reminder-last"
diff_id=$(echo "$changed" | xargs git diff HEAD -- | git hash-object --stdin)
[ "$diff_id" = "$(cat "$last_reminded" 2>/dev/null)" ] && exit 0
echo "$diff_id" > "$last_reminded"

reminder="Once the tests pass, apply the mutation-testing skill to verify test quality for these changed source files:
$changed"

if echo "$changed" | grep -q '\.php$'; then
  reminder="$reminder
Stryker doesn't cover the PHP: mutate its changed lines by hand, running packages/bdt-customisations/bin/test-docker.sh on each mutant."
fi

mutable=$(echo "$changed" | grep -E '^(packages|scripts)/' | grep -vE '/(test|test-support)/|\.d\.ts$|\.php$' | paste -sd, -)
if [ -n "$mutable" ]; then
  reminder="$reminder
Mutate them with Stryker:
pnpm mutate --mutate $mutable"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
