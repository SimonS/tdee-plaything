// Compares the files of the built site with another build's, and lists those that differ.
// Usage, after `pnpm deploy-all`: pnpm compare-builds <folder or URL> [path]...
//   pnpm compare-builds /tmp/dist-before              every file, with a copy of an earlier build
//   pnpm compare-builds https://example.com / /films/ these paths only, with a site; a URL needs paths
// Copy packages/bdt-astro/dist before a change to keep a build to compare with. Each build fetches
// its content, so new content is a difference too. The hashes in the names of scripts and
// stylesheets are ignored. Exits 1 when a file differs. `diff -r` can't ignore the hashes or read a
// site; `pnpm check-page --compare` compares how pages look.
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

// Stryker disable next-line StringLiteral: a test runs the script in a child process, where no mutant is active
const BUILD = "packages/bdt-astro/dist";
const USAGE =
  "Usage: pnpm compare-builds <folder or URL> [path]... (a URL needs paths, and each starts with /)";
const HASHES = /\.[\w-]{8}(?=\.(js|css)\b)/g;

const withoutHashes = (text) => text.replace(HASHES, "");
const fileAt = (path) => path.slice(1).replace(/(^|\/)$/, "$1index.html");

async function filesIn(folder) {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)));
}

async function download(url) {
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function open(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function readBuild(where, given) {
  const paths = given.length
    ? given
    : (await filesIn(where)).map((file) => `/${file}`);
  const files = await Promise.all(
    paths.map(async (path) => ({
      name: withoutHashes(fileAt(path)),
      content: URL.canParse(where)
        ? await download(new URL(path, where).href)
        : await open(join(where, fileAt(path))),
    })),
  );
  return Map.groupBy(
    files.filter(({ content }) => content),
    ({ name }) => name,
  );
}

const contents = (files) =>
  files
    .map(({ content }) => withoutHashes(content.toString("latin1")))
    .sort()
    .join();

function difference(now, before) {
  if (!now && !before) return "in neither build";
  if (!before) return "only in this build";
  if (!now) return "only in the earlier build";
  return contents(now) === contents(before) ? null : "changed";
}

export async function main([where, ...paths], current = BUILD) {
  const usable =
    where &&
    (paths.length > 0 || !URL.canParse(where)) &&
    paths.every((path) => path.startsWith("/"));
  if (!usable) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }

  const [now, before] = await Promise.all([
    readBuild(current, paths),
    readBuild(where, paths),
  ]);
  const files = new Set([
    ...paths.map(fileAt).map(withoutHashes),
    ...now.keys(),
    ...before.keys(),
  ]);
  const differing = [...files].sort().flatMap((file) => {
    const how = difference(now.get(file), before.get(file));
    return how ? [`${how}: ${file}`] : [];
  });
  console.log(`${differing.length} of ${files.size} files differ`);
  for (const line of differing) console.log(line);
  process.exitCode = differing.length > 0 ? 1 : 0;
}

// Stryker disable next-line ConditionalExpression,CallExpression,MethodExpression: a test runs the script in a child process, where no mutant is active
if (import.meta.main) main(process.argv.slice(2));
