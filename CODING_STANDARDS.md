# Coding standards

Judgement calls for review. Anything mechanical belongs in ESLint (`pnpm lint`) instead.

## Comments

A script or config file carries one **header**: what it is, its usage, and what [Tooling](#tooling) asks for. Below the header the code speaks through its names, and each step's reason goes in the commit message and the PR body. The only inline comment is a directive a tool reads (`// eslint-disable-next-line …`, `# shellcheck disable=…`).

Headers are **timeless**: they describe the code as it is. The incident, ticket or review that prompted a change lives in commits and PRs. When the code changes, the header changes with it.

A finding is any inline comment the diff adds other than a tool directive, and any header or comment the diff leaves untrue.

## Tooling

A job with a standard tool (a package manager, an update bot, a platform feature) uses that tool. A new custom format or script for such a job says why the standard tool doesn't fit.

## Proportion

A check or guardrail is sized to the risk it covers. A guard against an agent's own mistakes matches the forms the agent actually uses, and leftover edge cases are listed as known limits rather than handled.

## Production shape in tests

A test exercises what production runs. A mock, mount, environment value or override that exists only in the test is a finding, unless the test also covers the path production takes without it.
