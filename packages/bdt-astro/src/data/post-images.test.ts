import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import nock from "nock";
import { beforeEach, expect, test } from "vitest";
import { imageOf, sizesIn, useImageFolder } from "../test-support/images";
import { withLocalImages } from "./post-images";

const postWith = (content: string | null) => ({
  title: "A walk",
  slug: "a-walk",
  date: "2016-02-15T10:00:00",
  content,
  tags: { nodes: [] },
  categories: { nodes: [] },
  postFormats: { nodes: [] },
  isSticky: false,
});

const photo = (width: number, height: number, orientation?: number) =>
  imageOf(width, height).jpeg().withMetadata({ orientation }).toBuffer();

const PHOTO = "https://photos.example.com/canal.jpg";

const servePhoto = async (...size: Parameters<typeof photo>) =>
  nock("https://photos.example.com")
    .get("/canal.jpg")
    .once()
    .reply(200, await photo(...size));

const folder = useImageFolder();
let dir: string;

beforeEach(() => {
  dir = folder();
});

test("points an image at uncropped AVIF copies, with its own size", async () => {
  await servePhoto(2400, 1200);

  const { posts, files } = await withLocalImages(
    [
      postWith(
        `<p>Look:</p><img class="wide" src="${PHOTO}" alt="A canal" width="580" height="773" srcset="${PHOTO} 2400w" sizes="100vw">`,
      ),
    ],
    dir,
  );

  const [smallest, column, large, largest] = files.map(
    (file) => `/writing/images/${file}`,
  );
  expect(posts).toEqual([
    postWith(
      `<p>Look:</p><img class="wide" src="${largest}" alt="A canal" width="2400" height="1200" srcset="${smallest} 296w, ${column} 592w, ${large} 888w, ${largest} 1184w" sizes="(max-width: 37rem) 100vw, 37rem">`,
    ),
  ]);
  expect(await sizesIn(dir, files)).toEqual([
    { format: "heif", compression: "av1", width: 296, height: 148 },
    { format: "heif", compression: "av1", width: 592, height: 296 },
    { format: "heif", compression: "av1", width: 888, height: 444 },
    { format: "heif", compression: "av1", width: 1184, height: 592 },
  ]);
});

test.each([
  [200, [200]],
  [296, [296]],
  [700, [296, 592, 700]],
  [1184, [296, 592, 888, 1184]],
])(
  "never enlarges an image %ipx wide",
  async (width: number, widths: number[]) => {
    await servePhoto(width, 100);

    const { posts, files } = await withLocalImages(
      [postWith(`<img src="${PHOTO}">`)],
      dir,
    );

    expect((await sizesIn(dir, files)).map((size) => size.width)).toEqual(
      widths,
    );
    expect(posts[0]!.content).toContain(`width="${width}" height="100"`);
  },
);

test("turns a photo taken sideways the right way up", async () => {
  await servePhoto(200, 100, 6);

  const { posts, files } = await withLocalImages(
    [postWith(`<img src="${PHOTO}">`)],
    dir,
  );

  expect(posts[0]!.content).toContain('width="100" height="200"');
  expect(await sizesIn(dir, files)).toMatchObject([
    { width: 100, height: 200 },
  ]);
});

test("lets the browser size a lazy image from its place on the page", async () => {
  await servePhoto(200, 100);

  const { posts } = await withLocalImages(
    [postWith(`<img loading="lazy" src="${PHOTO}">`)],
    dir,
  );

  expect(posts[0]!.content).toContain(
    'sizes="auto, (max-width: 37rem) 100vw, 37rem"',
  );
});

test("downloads an image that Posts share once", async () => {
  await servePhoto(200, 100);
  const post = postWith(`<img src="${PHOTO}">`);

  const { posts, files } = await withLocalImages([post, post], dir);

  expect(posts[0]!.content).toContain(`src="/writing/images/${files[0]}"`);
  expect(posts[1]).toEqual(posts[0]);
  expect(files).toHaveLength(1);
});

test("keeps each image's copies from an earlier build, without downloading", async () => {
  await servePhoto(700, 350);
  nock("https://photos.example.com")
    .get("/lock.jpg")
    .once()
    .reply(200, await photo(200, 100));
  const posts = [
    postWith(
      `<img src="${PHOTO}"><img src="https://photos.example.com/lock.jpg">`,
    ),
  ];
  const first = await withLocalImages(posts, dir);

  const second = await withLocalImages(posts, dir);

  expect(second.posts).toEqual(first.posts);
  expect(second.files.sort()).toEqual(first.files.sort());
  expect(second.files).toHaveLength(4);
  expect(console.log).toHaveBeenLastCalledWith(
    "Post images: 2 images, 2 kept from an earlier build, 0 unavailable",
  );
});

test("makes the copies again when any size is missing", async () => {
  await servePhoto(700, 350);
  const posts = [postWith(`<img src="${PHOTO}">`)];
  const { files } = await withLocalImages(posts, dir);
  await rm(join(dir, files[1]!));
  await servePhoto(700, 350);

  await withLocalImages(posts, dir);

  expect((await readdir(dir)).sort()).toEqual([...files].sort());
});

test("leaves an image that can't be fetched as it was, and copies the others", async () => {
  await servePhoto(200, 100);
  nock("https://photos.example.com").get("/lost.jpg").reply(404);
  const lost =
    '<img src="https://photos.example.com/lost.jpg" srcset="https://photos.example.com/lost-2.jpg 2x">';
  const relative = '<img src="/static/lost.jpg">';

  const { posts, files } = await withLocalImages(
    [postWith(`${lost}${relative}<img src="${PHOTO}">`)],
    dir,
  );

  expect(posts[0]!.content).toContain(
    `${lost}${relative}<img src="/writing/images/${files[0]}"`,
  );
  expect(files).toHaveLength(1);
  expect(console.log).toHaveBeenLastCalledWith(
    "Post images: 3 images, 0 kept from an earlier build, 2 unavailable",
  );
});

test.each([null, "<p>Words &amp; more.</p>", '<img alt="No address">'])(
  "leaves a Post without images to copy as it was: %s",
  async (content) => {
    expect(await withLocalImages([postWith(content)], dir)).toEqual({
      posts: [postWith(content)],
      files: [],
    });
  },
);
