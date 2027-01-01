// Compares the files of the built site with another build's, and lists those that differ.
// Usage, after `pnpm deploy-all`: pnpm compare-builds <folder or URL> [path]...
//   pnpm compare-builds /tmp/dist-before              every file, with a copy of an earlier build
//   pnpm compare-builds https://example.com / /films/ these paths only, with a site; a URL needs paths
// Copy packages/bdt-astro/dist before a change to keep a build to compare with. Each build fetches
// its content, so new content is a difference too. Comparing every file ignores the hashes in the
// names of scripts and stylesheets; given paths, a page whose script or stylesheet changed differs.
// Known limit: comparing every file misses a page that swaps one script for another of the same name
// bar its hash. Exits 1 when a file differs. `diff -r` can't ignore the hashes or read a site;
// `pnpm check-page --compare` compares how pages look.
import { access, readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";

// Stryker disable next-line StringLiteral: a test runs the script in a child process, where no mutant is active
const BUILD = "packages/bdt-astro/dist";
const USAGE =
  "Usage: pnpm compare-builds <folder or URL> [path]... (a URL needs paths, and each starts with /)";
const HASHES = /\.[\w-]{8}(?=\.(js|css)\b)/g;

const withoutHashes = (text) => text.replace(HASHES, "");
const asBuilt = (text) => text;
const fileAt = (path) =>
  (extname(path) ? path : join(path, "index.html")).slice(1);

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

async function readIfPresent(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

const siteAt = (url) => ({
  read: ({ path }) => download(new URL(path, url).href),
});

const folderAt = (folder) => ({
  list: async () => (await filesIn(folder)).map((file) => ({ file })),
  read: async ({ file }) => {
    await access(folder);
    return readIfPresent(join(folder, file));
  },
});

async function readBuild({ list, read }, paths, normalise) {
  const sources = paths.length
    ? paths.map((path) => ({ path, file: fileAt(path) }))
    : await list();
  const files = await Promise.all(
    sources.map(async (source) => ({
      name: normalise(source.file),
      content: await read(source),
    })),
  );
  return Map.groupBy(
    files
      .filter(({ content }) => content)
      .map(({ name, content }) => ({
        name,
        text: normalise(content.toString("latin1")),
      })),
    ({ name }) => name,
  );
}

const contents = (files) =>
  files
    .map(({ text }) => text)
    .sort()
    .join();

function difference(now, before) {
  if (!now && !before) return "in neither build";
  if (!before) return "only in this build";
  if (!now) return "only in the other build";
  return contents(now) === contents(before) ? null : "changed";
}

export async function main([where, ...paths], current = BUILD) {
  const other =
    where && (URL.canParse(where) ? siteAt(where) : folderAt(where));
  const usable =
    other &&
    (paths.length > 0 || other.list) &&
    paths.every((path) => path.startsWith("/"));
  if (!usable) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }

  const normalise = paths.length ? asBuilt : withoutHashes;
  const [now, before] = await Promise.all([
    readBuild(folderAt(current), paths, normalise),
    readBuild(other, paths, normalise),
  ]);
  const files = new Set([
    ...paths.map(fileAt),
    ...now.keys(),
    ...before.keys(),
  ]);
  const differing = [...files].sort().flatMap((file) => {
    const kind = difference(now.get(file), before.get(file));
    return kind ? [`${kind}: ${file}`] : [];
  });
  console.log(`${differing.length} of ${files.size} files differ`);
  for (const line of differing) console.log(line);
  process.exitCode = differing.length > 0 ? 1 : 0;
}

// Stryker disable next-line ConditionalExpression,CallExpression,MethodExpression: a test runs the script in a child process, where no mutant is active
if (import.meta.main) main(process.argv.slice(2));
