#!/bin/bash
# After a successful test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
# The mutate command takes every changed .ts or .tsx file in packages/ and .js file in
# scripts/, outside tests, test folders and type declarations. Known limit: it also takes
# files no test imports, such as packages/types and packages/bdt-cdk/bin; given only those,
# Stryker stops with "No tests were executed". Deleted files are left out, and it stays
# quiet while the changed source is the same as at its last reminder (kept in
# .git/mutation-reminder-last).
input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?test|vitest' || exit 0

changed=$(git diff --name-only --diff-filter=d HEAD -- '*.ts' '*.tsx' ':(glob)scripts/**/*.js' 2>/dev/null \
  | grep -v '\.test\.' \
  | grep -v '\.spec\.' \
  | grep -v '\.integration\.')
[ -n "$changed" ] || exit 0

last_reminded="$(git rev-parse --git-dir)/mutation-reminder-last"
diff_id=$(echo "$changed" | xargs git diff HEAD -- | git hash-object --stdin)
[ "$diff_id" = "$(cat "$last_reminded" 2>/dev/null)" ] && exit 0
echo "$diff_id" > "$last_reminded"

reminder="Tests passed. Apply the mutation-testing skill to verify test quality for these changed source files:
$changed"

mutable=$(echo "$changed" | grep -E '^(packages|scripts)/' | grep -vE '/(test|test-support)/|\.d\.ts$' | paste -sd, -)
if [ -n "$mutable" ]; then
  reminder="$reminder
Mutate them with Stryker:
pnpm mutate --mutate $mutable"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
