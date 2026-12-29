#!/usr/bin/env node
// Writes the patches bin/mutate-docker.sh runs, one for each replacement listed on stdin.
// Usage: bin/write-mutants.mjs <mutants-dir> < replacements.txt
// README.md has the list's format, which holds PHP unescaped. diff makes the patches, but needs
// an edited copy of the file for each. The folder is created, or must be empty. Exits 1, writing
// no patches, when a replacement changes nothing or its text isn't in its file exactly once.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const REPLACEMENT = /^<<<<\n(.*?)^====\n(.*?)^>>>>$/gms;
const plugin = join(import.meta.dirname, "..");
const [mutantsDir] = process.argv.slice(2);

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const readReplacements = (list) => {
  let file;
  let end = 0;
  const replacements = [...list.matchAll(REPLACEMENT)].map((match) => {
    file = list.slice(end, match.index).trim() || file;
    end = match.index + match[0].length;
    return { file, from: match[1].slice(0, -1), to: match[2].slice(0, -1) };
  });
  const rest = list.slice(end).trim();
  if (!replacements.length || rest) stop(`Not a replacement: ${rest}`);
  return replacements;
};

const patch = ({ file, from, to }) => {
  if (from === to) stop(`Changes nothing in ${file}:\n${from}`);
  const parts = readFileSync(join(plugin, file), "utf8").split(from);
  if (parts.length !== 2)
    stop(`In ${file} ${parts.length - 1} times, not once:\n${from}`);
  return spawnSync(
    "diff",
    ["-u", "-L", `a/${file}`, "-L", `b/${file}`, join(plugin, file), "-"],
    { input: parts.join(to), encoding: "utf8" },
  ).stdout;
};

if (!mutantsDir)
  stop("Usage: bin/write-mutants.mjs <mutants-dir> < replacements.txt");
mkdirSync(mutantsDir, { recursive: true });
if (readdirSync(mutantsDir).length) stop(`${mutantsDir} isn't empty`);

const replacements = readReplacements(readFileSync(0, "utf8"));
const patches = replacements.map(patch);
patches.forEach((text, i) => {
  const number = String(i + 1).padStart(2, "0");
  const name = basename(replacements[i].file, ".php");
  writeFileSync(join(mutantsDir, `${number}-${name}.patch`), text);
});
console.log(`${patches.length} mutants in ${mutantsDir}`);
