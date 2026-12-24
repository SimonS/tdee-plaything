#!/bin/bash
# Auto-lint TypeScript/JavaScript files after Claude edits them, and hand PHP_CodeSniffer's
# findings on the plugin's PHP back to Claude (exit 2). Quiet when Docker isn't running or vendor/ is missing.
input=$(cat)
file=$(echo "$input" | jq -r '.tool_input.file_path // empty')
if [[ "$file" =~ ^(.*/packages/bdt-customisations)/(.*\.php)$ ]]; then
  docker info >/dev/null 2>&1 || exit 0
  out=$("${BASH_REMATCH[1]}/bin/lint-docker.sh" "${BASH_REMATCH[2]}" 2>&1)
  case $? in 1 | 2) echo "$out" >&2; exit 2 ;; esac
  exit 0
fi
[[ "$file" =~ \.(ts|tsx|js|jsx)$ ]] || exit 0
pnpm exec oxlint --fix "$file" 2>/dev/null || true
pnpm exec prettier --write "$file" >/dev/null 2>&1 || true
exit 0
