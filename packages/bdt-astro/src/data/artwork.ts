import type { Podcast } from "@bdt-types/bdt";
import sharp from "sharp";
import { copyImages, fileStemOf } from "./image-copies";

export const ARTWORK_DIR = ".cache/podcast-artwork";
const SIDES = [224, 320, 640] as const;
const DEFAULT_SIDE = 320;

const fileOf = (url: string, side: number): string =>
  `${fileStemOf(url)}-${side}.avif`;

const pathOf = (url: string, side: number): string =>
  `/artwork/${fileOf(url, side)}`;

const filesOf = (url: string): string[] =>
  SIDES.map((side) => fileOf(url, side));

export const withLocalArtwork = async <T extends Podcast>(
  podcasts: T[],
  dir: string,
): Promise<{ podcasts: T[]; files: string[] }> => {
  const copies = await copyImages(
    podcasts.map(({ feedImage }) => feedImage).filter(Boolean),
    {
      dir,
      label: "Podcast artwork",
      noun: "covers",
      findKept: (url, kept) => {
        const files = filesOf(url);
        return files.every((file) => kept.has(file)) ? files : undefined;
      },
      planCopies: async (url, original) => ({
        result: filesOf(url),
        copies: SIDES.map((side) => ({
          file: fileOf(url, side),
          image: sharp(original).resize(side, side),
        })),
      }),
    },
  );

  return {
    podcasts: podcasts.map((podcast) =>
      copies.has(podcast.feedImage)
        ? {
            ...podcast,
            feedImage: pathOf(podcast.feedImage, DEFAULT_SIDE),
            feedImageSrcSet: SIDES.map(
              (side) => `${pathOf(podcast.feedImage, side)} ${side}w`,
            ).join(", "),
          }
        : { ...podcast, feedImage: "" },
    ),
    files: [...copies.values()].flat(),
  };
};
