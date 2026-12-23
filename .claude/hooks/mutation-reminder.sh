#!/bin/bash
# After a successful test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
# The mutate command takes every changed file in packages/ outside test folders and
# type declarations. Known limit: it also takes files no test imports, such as
# packages/types and packages/bdt-cdk/bin; given only those, Stryker stops with
# "No tests were executed".
input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?test|vitest' || exit 0

changed=$(git diff --name-only HEAD -- '*.ts' '*.tsx' 2>/dev/null \
  | grep -v '\.test\.' \
  | grep -v '\.spec\.' \
  | grep -v '\.integration\.')
[ -n "$changed" ] || exit 0

reminder="Tests passed. Apply the mutation-testing skill to verify test quality for these changed source files:
$changed"

mutable=$(echo "$changed" | grep '^packages/' | grep -vE '/(test|test-support)/|\.d\.ts$' | paste -sd, -)
if [ -n "$mutable" ]; then
  reminder="$reminder
Mutate them with Stryker:
pnpm mutate --mutate $mutable"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
