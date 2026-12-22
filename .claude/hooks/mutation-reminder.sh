#!/bin/bash
# After a successful test run, remind Claude to apply the mutation-testing skill
# to any changed source files — ensuring tests would catch real bugs, not just execute code.
input=$(cat)
cmd=$(echo "$input" | jq -r '.tool_input.command // empty')
exit_code=$(echo "$input" | jq -r '(.tool_response.exit_code // 1) | tostring')

echo "$cmd" | grep -qE 'pnpm ([^;&|]* )?test|vitest' || exit 0
[ "$exit_code" = "0" ] || exit 0

changed=$(git diff --name-only HEAD -- '*.ts' '*.tsx' 2>/dev/null \
  | grep -v '\.test\.' \
  | grep -v '\.spec\.' \
  | grep -v '\.integration\.')
[ -n "$changed" ] || exit 0

reminder="Tests passed. Apply the mutation-testing skill to verify test quality for these changed source files:
$changed"

cdk=$(echo "$changed" | sed -n 's|^packages/bdt-cdk/||p' | grep -v '^test/' | paste -sd, -)
if [ -n "$cdk" ]; then
  reminder="$reminder
Mutate the bdt-cdk ones with Stryker:
pnpm --filter @tdee/bdt-cdk mutate --mutate $cdk"
fi

jq -n --arg reminder "$reminder" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $reminder}}'
exit 0
