import { expect, test, vi } from "vitest";
import { ARTWORK_DIR } from "../../packages/bdt-astro/src/data/artwork";
import { POST_IMAGES_DIR } from "../../packages/bdt-astro/src/data/post-images";
import { onPostBuild, onPreBuild } from "./index.js";

const cacheOf = (found) => ({
  restore: vi.fn().mockResolvedValue(found),
  save: vi.fn().mockResolvedValue(found),
});

const folders = [
  [`packages/bdt-astro/${ARTWORK_DIR}`],
  [`packages/bdt-astro/${POST_IMAGES_DIR}`],
];

test("puts back the images an earlier build kept, before the build", async () => {
  const cache = cacheOf(true);

  await onPreBuild({ utils: { cache } });

  expect(cache.restore.mock.calls).toEqual(folders);
  expect(cache.save).not.toHaveBeenCalled();
});

test("keeps the images for the next build, after the build", async () => {
  const cache = cacheOf(true);

  await onPostBuild({ utils: { cache } });

  expect(cache.save.mock.calls).toEqual(folders);
  expect(cache.restore).not.toHaveBeenCalled();
});

test.each([
  [onPreBuild, true, "restored podcast artwork", "restored Post images"],
  [
    onPreBuild,
    false,
    "no podcast artwork to restore",
    "no Post images to restore",
  ],
  [onPostBuild, true, "saved podcast artwork", "saved Post images"],
  [onPostBuild, false, "no podcast artwork to save", "no Post images to save"],
])("says whether there were any", async (event, found, artwork, images) => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});

  await event({ utils: { cache: cacheOf(found) } });

  expect(log.mock.calls).toEqual([
    [`keep-images: ${artwork}`],
    [`keep-images: ${images}`],
  ]);
  log.mockRestore();
});

test.each([
  [onPreBuild, "restore"],
  [onPostBuild, "save"],
])("fails only the plugin when the cache does", async (event, action) => {
  const error = new Error("EACCES: permission denied");
  const cache = { [action]: vi.fn().mockRejectedValue(error) };
  const failPlugin = vi.fn();

  await event({ utils: { cache, build: { failPlugin } } });

  expect(failPlugin.mock.calls).toEqual([
    [`Couldn't ${action} podcast artwork`, { error }],
    [`Couldn't ${action} Post images`, { error }],
  ]);
});
