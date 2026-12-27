// Makes the Playground's own copies of podcast artwork: square AVIFs, sized for the entry's slot.
// Copies already in `dir` are used as they are. Astro's image service fails the build when a remote
// image can't be fetched, and by then the pages that name it are written; here that podcast has no
// artwork instead.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Podcast } from "@bdt-types/bdt";
import sharp from "sharp";

export const ARTWORK_DIR = "node_modules/.cache/podcast-artwork";
const SIDES = [224, 320, 640] as const;
const DEFAULT_SIDE = 320;
const DOWNLOADS_AT_ONCE = 8;
const DOWNLOAD_LIMIT_MS = 60_000;

const fileOf = (url: string, side: number): string =>
  `${createHash("sha256").update(url).digest("hex").slice(0, 16)}-${side}.avif`;

const pathOf = (url: string, side: number): string =>
  `/artwork/${fileOf(url, side)}`;

const hasCopies = (url: string, dir: string): boolean =>
  SIDES.every((side) => existsSync(join(dir, fileOf(url, side))));

const writeWhole = async (path: string, copy: Buffer): Promise<void> => {
  const partial = `${path}.part`;
  await writeFile(partial, copy);
  await rename(partial, path);
};

const makeCopies = async (url: string, dir: string): Promise<void> => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(DOWNLOAD_LIMIT_MS),
  });
  if (!response.ok) throw new Error(response.statusText);
  const original = await response.arrayBuffer();
  const copies = await Promise.all(
    SIDES.map((side) => sharp(original).resize(side, side).avif().toBuffer()),
  );
  await Promise.all(
    SIDES.map((side, i) =>
      writeWhole(join(dir, fileOf(url, side)), copies[i]!),
    ),
  );
};

const makeMissingCopies = async (
  urls: string[],
  dir: string,
): Promise<Set<string>> => {
  const unavailable = new Set<string>();
  const waiting = urls.values();
  const work = async () => {
    for (const url of waiting) {
      try {
        await makeCopies(url, dir);
      } catch {
        unavailable.add(url);
      }
    }
  };
  await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, work));
  return unavailable;
};

export const withLocalArtwork = async <T extends Podcast>(
  podcasts: T[],
  dir: string,
): Promise<{ podcasts: T[]; files: string[] }> => {
  await mkdir(dir, { recursive: true });
  const covers = [
    ...new Set(podcasts.map(({ feedImage }) => feedImage)),
  ].filter(Boolean);
  const missing = covers.filter((url) => !hasCopies(url, dir));
  const unavailable = await makeMissingCopies(missing, dir);
  console.log(
    `Podcast artwork: ${covers.length} covers, ${covers.length - missing.length} kept from an earlier build, ${unavailable.size} unavailable`,
  );

  const available = new Set(covers.filter((url) => !unavailable.has(url)));
  return {
    podcasts: podcasts.map((podcast) =>
      available.has(podcast.feedImage)
        ? {
            ...podcast,
            feedImage: pathOf(podcast.feedImage, DEFAULT_SIDE),
            feedImageSrcSet: SIDES.map(
              (side) => `${pathOf(podcast.feedImage, side)} ${side}w`,
            ).join(", "),
          }
        : { ...podcast, feedImage: "" },
    ),
    files: [...available].flatMap((url) =>
      SIDES.map((side) => fileOf(url, side)),
    ),
  };
};
