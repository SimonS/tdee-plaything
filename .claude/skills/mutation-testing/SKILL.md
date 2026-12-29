---
name: mutation-testing
description: Mutation-test changed source after its tests pass. Use when running `pnpm mutate`, killing or accepting a surviving mutant, or mutating the plugin's PHP.
---

<!-- Adapted from Paul Hammond's dotfiles with thanks.
     Source: https://github.com/citypaul/.dotfiles -->

# Mutation Testing

The MUTATE and KILL MUTANTS steps of the cycle in `CLAUDE.md`. They come before REFACTOR, so the tests are proven before the code moves.

## 1. Run the mutants

**Files the `mutate` command covers** (`CLAUDE.md` has it and its path format): run it on the changed files, narrowed to `<file>:<start>-<end>` when only part of a file changed. Leave the working tree alone until it ends.

**The plugin's PHP**: pick the mutants yourself. List them as replacements, write the patches to a folder outside the repo with `packages/bdt-customisations/bin/write-mutants.mjs <mutants-dir>`, and run them all with `packages/bdt-customisations/bin/mutate-docker.sh <mutants-dir>`. The plugin's `README.md` has the list's format and what `mutate-docker.sh` prints. Cover each changed line's:

- conditions: move each boundary (`<` to `<=`), negate, and swap `&&` with `||`
- values: arithmetic operators, booleans, strings to empty, arrays to empty
- statements: remove a call, a block's body, or an early return
- return values: return something else of the same type
- null handling: drop `??` and `?->`

An `invalid` patch hasn't been tested: fix it and run it again.

Done when every mutant is killed, timed out, or on the list of survivors.

## 2. Clear the survivors

Each surviving mutant, Stryker's `Survived` and `NoCoverage` or a patch that `mutate-docker.sh` reports `survived`, ends one of three ways:

1. **A test**, when a realistic bug would look like the mutant. See it fail against the mutant and pass against the original.
2. **Simpler code**, when the mutant shows that a condition, fallback or string isn't needed.
3. **Accepted**, as below.

Ask the maintainer when it's unclear whether a mutant is a real risk, or when the test to kill it would be hard to name.

Tests that let mutants live usually use values where the mutant agrees with the original: 0 with `+`, 1 with `*`, a list of one, or operands that are both true.

## Accepting a survivor

A survivor is accepted when no realistic bug would produce it: it's equivalent, visual only, a name, or response or log text.

1. **Rewrite first**, when a rewrite that behaves the same removes the mutant: `Math.max(i - 7, 0)` for `i - 7 >= 0 ? i - 7 : 0`, `filter.from` once `filter?.from` has checked `filter`, deleting a branch no caller reaches.
2. **Otherwise mark it**. A PHP mutant goes in the PR's description with its reason. In TypeScript and JavaScript, put a directive on the line above the mutant: `// Stryker disable next-line <Mutators>: <reason>`, the mutators comma-separated as the report names them, the reason saying why no bug hides there.

Where a directive takes effect:

- It applies to mutants whose node starts on the next line, and to every mutant of the named mutators there, killed ones included. Where a killed mutant shares the line, a rewrite keeps it reported.
- In JSX, split an element so each attribute sits on its own line and put the directive between the attributes; for a child expression, put it inside the braces: `{` then the directive then `lede && …` then `}`.
- A directive above `if (x) {` also covers the block that opens on that line. An `else` block opens on the `} else {` line, where no directive can sit: rewrite it, unless it only logs, which `stryker-ignorers.mjs` already Ignores.
- In a method chain split over lines, a directive above a `.call(…)` line doesn't take: rewrite, as `Math.max(i - 7, 0)` replaced the ternary inside `.slice(…)`.
- Rerun `pnpm mutate` on the file: the mutant reads Ignored with its reason. A killed mutant that moved to Ignored is the cue to rewrite instead.
