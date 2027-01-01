# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BDT Playground — a personal monorepo for experimentation. AstroJS frontend, WordPress CMS (external, on Hetzner), GraphQL API, AWS CDK infrastructure. Deployed at playground.breakfastdinnertea.co.uk.

## Commands

```bash
pnpm install              # Install dependencies (use --frozen-lockfile in CI)
pnpm test                 # Run every package's tests with Vitest
pnpm lint                 # Oxlint across the repo, then prettier --check on .js/.jsx/.ts/.tsx
pnpm test:coverage        # Vitest with coverage
pnpm test:integration     # Integration tests only
pnpm deploy-all           # Build Astro site
pnpm typecheck            # tsc in every package (bdt-astro runs astro sync first)
pnpm verify               # Tests, lint, and build then typecheck, side by side

# After a build: picture and check pages in Chrome. Use it instead of writing a browser script: it can also
# compare builds, check a URL and watch for movement (options in packages/bdt-astro/scripts/check-page.mjs)
pnpm check-page /films/ --click "Week 11: 1 film"

# After a build: list the files that differ from a copy of an earlier build, or from a site for the paths
# given (scripts/compare-builds.js)
pnpm compare-builds /tmp/dist-before
pnpm compare-builds https://playground.breakfastdinnertea.co.uk / /films/ /podcasts/page/1/

# See which commit a deploy was built from
curl -s https://playground.breakfastdinnertea.co.uk/build.json

# Run tests or the type check for a single package
pnpm --filter @tdee/bdt-components test
pnpm --filter @tdee/bdt-cdk test
pnpm --filter @tdee/bdt-astro typecheck

# Run a single test file
pnpm vitest run packages/film-fetcher/src/getAllFilms.test.ts

# Test and lint the WordPress plugin (PHP) in Docker; arguments go to phpunit and phpcs
packages/bdt-customisations/bin/test-docker.sh --filter test_feed_title_is_decoded
packages/bdt-customisations/bin/lint-docker.sh

# Mutation-test the plugin's PHP: write one patch per mutant from a list, then run them; other arguments go to phpunit
packages/bdt-customisations/bin/write-mutants.mjs <mutants-dir> < replacements.txt
packages/bdt-customisations/bin/mutate-docker.sh <mutants-dir> --filter Weighin

# Mutation-test source files in packages/ and scripts/**/*.js with Stryker, running their Vitest tests:
# comma-separated paths from the repo root, with ? for each bracket in a name, each optionally narrowed
# to <file>:<start>-<end>. The run rewrites the files it mutates in place until it ends, so every
# package's tests import the mutants.
# Log text passed straight to console.* (template literals only when every placeholder is a plain name
# or property), and deleting a log of only text and plain values or a block of nothing else, is
# reported as Ignored (stryker-ignorers.mjs)
pnpm mutate --mutate packages/bdt-cdk/lambda/strava-receiver/index.ts,packages/wp-fetcher/src/getAllPosts.ts

# CDK (aws-cdk CLI is a devDependency of bdt-cdk, use pnpm exec to invoke it)
pnpm --filter @tdee/bdt-cdk exec cdk synth
pnpm --filter @tdee/bdt-cdk exec cdk deploy
```

Note: the root `vitest.config.mts` lists each package as a Vitest project; `bdt-components` (jsdom) and `bdt-cdk` have their own `vitest.config.mts`. Test globals (`describe`, `expect`, `vi`) are on.

## Architecture

**Monorepo** managed with pnpm workspaces (Node from `.nvmrc`; pnpm installed with `npm install -g pnpm`, which runs the version in `packageManager` in `package.json`; settings, build-script approvals and overrides in `pnpm-workspace.yaml`). Packages live in `packages/`.

**Core packages:**
- `bdt-astro` — Main website (AstroJS, React 19, Nanostores)
- `bdt-components` — Shared React component library (Recharts)
- `bdt-cdk` — AWS CDK infrastructure (Lambda, SQS, SSM)
- `bdt-customisations` — WordPress PHP plugin
- `data-wranglers` — Data transformation utilities
- `types` — Shared TypeScript types

**Fetcher packages** (`*-fetcher`) — Each ingests data from an external source (Letterboxd, WordPress, podcasts, weight tracking, etc.) using GraphQL or HTTP.

**Other:** `overcast` (podcast utilities)

## Conventions

**British English is required** in all documentation and user-facing strings: `customisation` not customization, `centred` not centered, `organisation` not organization.

**TDD** — Follow the Red-Green-Mutate-Kill Mutants-Refactor cycle. Tests use Vitest. HTTP mocking uses `nock`. Test files: `*.test.ts`, `*.spec.ts`, `*.integration.ts`. After tests pass, apply the `mutation-testing` skill to verify test quality on changed source files; for source files in `packages/` and `scripts/**/*.js`, the `mutate` command above generates and runs the mutants, and the plugin's `bin/mutate-docker.sh` runs PHP mutants picked by hand. Every file holds at 100%: a survivor gets a test, or is accepted in the code as the skill's "Accepting a survivor" says. `git push` runs `scripts/mutation-gate.sh`, which mutates the source the branch changes and fails the push below 100%; allow it a few minutes.

**TypeScript** — Strict mode in every package. Every package but bdt-astro extends `tsconfig.base.json`; bdt-astro extends Astro's.

**Reviews** — Reviews apply `CODING_STANDARDS.md`.

**Issues and public text** — Work is planned in a private tracker, so this repo's issues are for Renovate's dashboard and outside reports. Commits and PRs say what changed and why in terms of the code; the live site's state, incidents and planning belong in the tracker.

## Claude Code Setup

**Skills** — Project-level skills live in `.claude/skills/` and are auto-discovered. The `mutation-testing` skill (adapted from [Paul Hammond's dotfiles](https://github.com/citypaul/.dotfiles)) guides the mutation testing step of the TDD cycle.

**Superpowers** — The [obra/superpowers](https://github.com/obra/superpowers) plugin is enabled via `.claude/settings.json` and provides structured workflow skills (TDD enforcement, task planning, git worktrees, etc.).

**Hooks** — `.claude/settings.json` configures automatic hooks:
- After editing a `.ts`/`.tsx`/`.js`/`.jsx` file: `oxlint --fix` and `prettier --write` run on the changed file.
- After editing the plugin's PHP: PHP_CodeSniffer's findings on the file come back to Claude.
- After a test run, the plugin's included: a reminder fires to apply the `mutation-testing` skill to any changed source files, with one `mutate` command for those in `packages/` and `scripts/`.

## CI/CD

A pre-commit hook (husky, installed by `pnpm install`) runs `oxlint --fix` and `prettier --write` on staged files through lint-staged. GitHub Actions runs `pnpm lint`, ShellCheck on `.claude/hooks/*.sh`, `pnpm typecheck` and `pnpm test` on PRs to master, and PHP_CodeSniffer and PHPUnit when the plugin changes. CodeQL analysis runs weekly and on pushes to master. Deployment is via Netlify (config in `netlify.toml`). WordPress is deployed from a separate infrastructure repo, which pins a commit of this one for the plugin.
