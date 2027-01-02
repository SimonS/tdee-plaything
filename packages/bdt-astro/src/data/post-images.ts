// Points the images in Posts at the Playground's own copies, in widths that suit a Post's column. A
// copy's file name carries its original's size, so that a later build can give an image's dimensions,
// and tell which widths it should have, without downloading it.
import type { WPPost } from "@bdt-types/bdt";
import { load, type CheerioAPI } from "cheerio";
import sharp from "sharp";
import { copyImages, fileStemOf } from "./image-copies";

export const POST_IMAGES_DIR = ".cache/post-images";
const WIDTHS = [296, 592, 888, 1184];
const WIDEST = Math.max(...WIDTHS);
const SIZES = "(max-width: 37rem) 100vw, 37rem";

interface Picture {
  width: number;
  height: number;
  copies: { file: string; width: number }[];
}

const pictureOf = (url: string, width: number, height: number): Picture => ({
  width,
  height,
  copies: [
    ...WIDTHS.filter((narrower) => narrower < width),
    ...(width > WIDEST ? [] : [width]),
  ].map((copyWidth) => ({
    file: `${fileStemOf(url)}-${width}x${height}-${copyWidth}.avif`,
    width: copyWidth,
  })),
});

const findKept = (url: string, kept: Set<string>): Picture | undefined =>
  [...kept]
    .map((file) => {
      const [, width, height] = file.split(/[-x]/);
      return pictureOf(url, Number(width), Number(height));
    })
    .find(({ copies }) => copies.every(({ file }) => kept.has(file)));

const pathOf = (file: string): string => `/writing/images/${file}`;

const showCopies = (
  image: ReturnType<CheerioAPI>,
  { width, height, copies }: Picture,
): void => {
  const isLazy = image.attr("loading") === "lazy";
  image.attr({
    src: pathOf(copies.at(-1)!.file),
    width: String(width),
    height: String(height),
    srcset: copies
      .map((copy) => `${pathOf(copy.file)} ${copy.width}w`)
      .join(", "),
    sizes: isLazy ? `auto, ${SIZES}` : SIZES,
  });
};

const imagesIn = (content: string) => {
  const $ = load(content, null, false);
  const images = $("img[src]")
    .toArray()
    .map((element) => {
      const image = $(element);
      return { image, url: image.attr("src")! };
    });
  return { $, images };
};

export const withLocalImages = async (
  posts: WPPost[],
  dir: string,
): Promise<{ posts: WPPost[]; files: string[] }> => {
  const parsed = posts.map((post) => ({
    post,
    // Stryker disable next-line StringLiteral: text in place of no content has no images either
    ...imagesIn(post.content ?? ""),
  }));

  const pictures = await copyImages(
    parsed.flatMap(({ images }) => images.map(({ url }) => url)),
    {
      dir,
      label: "Post images",
      noun: "images",
      findKept,
      planCopies: async (url, original) => {
        const { autoOrient } = await sharp(original).metadata();
        const picture = pictureOf(url, autoOrient.width, autoOrient.height);
        return {
          result: picture,
          copies: picture.copies.map(({ file, width }) => ({
            file,
            image: sharp(original).autoOrient().resize(width),
          })),
        };
      },
    },
  );

  return {
    posts: parsed.map(({ post, $, images }) => {
      for (const { image, url } of images) {
        const picture = pictures.get(url);
        if (picture) showCopies(image, picture);
      }
      return { ...post, content: post.content && $.html() };
    }),
    files: [...pictures.values()].flatMap(({ copies }) =>
      copies.map(({ file }) => file),
    ),
  };
};
