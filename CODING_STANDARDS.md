# Coding standards

Judgement calls for review. Anything mechanical belongs in Oxlint or Prettier (`pnpm lint`), or in PHP_CodeSniffer for the plugin, instead.

## Broken windows

Fix every smell the change adds or copies, however small. Fix those already in the functions, components and style rules it edits, in a separate commit. Report any existing one whose fix needs files the change doesn't touch.

Review behaviour and structure before wording. Wording is a finding only when it's untrue or breaks a rule in this repo.

## Structure

Each component does one job. One that does more than one of these is a finding, whether it's new or has grown: works out data, words it, lays it out. Formatting a value or passing words to a shared piece is part of the one job.

Compare new code and styles with the whole repo, beyond the diff. A second copy of an existing pattern is a finding that names the original. The change that adds the copy replaces both with one shared piece, even when that means editing the original's file.

Layout styles arrange whatever they're given. A selector or class in a layout that names a kind of content (a podcast, a weigh-in) belongs in that kind's own component.

A one-off element in a page is styled through a named class or a shared component. Bare element selectors are for site-wide defaults, WordPress's HTML and a component's own contents.

## Comments

Comments are sparing, and each one adds what the code can't say. Most files need none: a config file for a well-known tool reads through that tool's documentation. A script, or a file whose purpose its name and tool don't make plain, may carry one **header**: what it is, its usage, and what [Tooling](#tooling) asks for. Below any header the code speaks through its names, and each step's reason goes in the commit message and the PR body. The only inline comment is a directive a tool reads (`// oxlint-disable-next-line …`, `# shellcheck disable=…`).

Headers are **timeless**: they describe the code as it is. The incident, ticket or review that prompted a change lives in commits and PRs. When the code changes, the header changes with it.

A finding is any inline comment the diff adds other than a tool directive, any comment that restates the code or its tool's documentation, and any header or comment the diff leaves untrue.

## Tooling

A job with a standard tool (a package manager, an update bot, a platform feature) uses that tool. A new custom format or script for such a job says why the standard tool doesn't fit.

## Proportion

A check or guardrail is sized to the risk it covers. A guard against an agent's own mistakes matches the forms the agent actually uses, and leftover edge cases are listed as known limits rather than handled.

## Behaviour in tests

A test checks what the code does for whoever uses it: a person on the page, or the code that calls it. It passes after any rewrite that keeps that behaviour, and fails when the behaviour breaks. A test that can't do both is a finding.

## Production shape in tests

A test exercises what production runs. A mock, mount, environment value or override that exists only in the test is a finding, unless the test also covers the path production takes without it.

Test data is invented. A value that could be someone's real record (a reading, a name, a private URL) is a finding.

Behaviour that changes at a breakpoint is tested on both sides of it: `renderOnPhone` in `bdt-components/src/test-support/phone.ts` renders at phone width, with the components' CSS.
