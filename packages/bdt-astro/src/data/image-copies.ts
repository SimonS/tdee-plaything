// Makes the Playground's own copies of other sites' images, as AVIFs. Copies already in `dir` are
// used as they are. Astro's image service fails the build when a remote image can't be fetched, and
// by then the pages that name it are written; here that image is left out of the result instead.
import { createHash } from "node:crypto";
import { mkdir, readdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Sharp } from "sharp";

const DOWNLOADS_AT_ONCE = 8;
const DOWNLOAD_LIMIT_MS = 60_000;

interface PlannedCopy {
  file: string;
  image: Sharp;
}

interface Copier<T> {
  dir: string;
  label: string;
  noun: string;
  findKept: (url: string, kept: Set<string>) => T | undefined;
  planCopies: (
    url: string,
    original: ArrayBuffer,
  ) => Promise<{ result: T; copies: PlannedCopy[] }>;
}

export const fileStemOf = (url: string): string =>
  createHash("sha256").update(url).digest("hex").slice(0, 16);

const download = async (url: string): Promise<ArrayBuffer> => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(DOWNLOAD_LIMIT_MS),
  });
  if (!response.ok) throw new Error(response.statusText);
  return response.arrayBuffer();
};

const writeWhole = async (path: string, content: Buffer): Promise<void> => {
  const partial = `${path}.part`;
  await writeFile(partial, content);
  await rename(partial, path);
};

const writeCopies = async (
  dir: string,
  copies: PlannedCopy[],
): Promise<void> => {
  const encoded = await Promise.all(
    copies.map(async ({ file, image }) => ({
      path: join(dir, file),
      content: await image.avif().toBuffer(),
    })),
  );
  await Promise.all(
    encoded.map(({ path, content }) => writeWhole(path, content)),
  );
};

export const copyImages = async <T>(
  urls: string[],
  { dir, label, noun, findKept, planCopies }: Copier<T>,
): Promise<Map<string, T>> => {
  await mkdir(dir, { recursive: true });
  const files = new Set(await readdir(dir));
  const copied = new Map<string, T>();
  const wanted = new Set(urls);
  const missing = [...wanted].filter((url) => {
    const kept = findKept(url, files);
    if (kept) copied.set(url, kept);
    return !kept;
  });
  const keptCount = copied.size;

  const makeCopies = async (url: string) => {
    const { result, copies } = await planCopies(url, await download(url));
    await writeCopies(dir, copies);
    copied.set(url, result);
  };
  const waiting = missing.values();
  const work = async () => {
    for (const url of waiting) await makeCopies(url).catch(() => {});
  };
  await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, work));
  console.log(
    `${label}: ${wanted.size} ${noun}, ${keptCount} kept from an earlier build, ${wanted.size - copied.size} unavailable`,
  );
  return copied;
};
