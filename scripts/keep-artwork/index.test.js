import { expect, test, vi } from "vitest";
import { ARTWORK_DIR } from "../../packages/bdt-astro/src/data/artwork";
import { onPostBuild, onPreBuild } from "./index.js";

const cacheOf = (found) => ({
  restore: vi.fn().mockResolvedValue(found),
  save: vi.fn().mockResolvedValue(found),
});

const artwork = `packages/bdt-astro/${ARTWORK_DIR}`;

test("puts back the artwork an earlier build kept, before the build", async () => {
  const cache = cacheOf(true);

  await onPreBuild({ utils: { cache } });

  expect(cache.restore.mock.calls).toEqual([[artwork]]);
  expect(cache.save).not.toHaveBeenCalled();
});

test("keeps the artwork for the next build, after the build", async () => {
  const cache = cacheOf(true);

  await onPostBuild({ utils: { cache } });

  expect(cache.save.mock.calls).toEqual([[artwork]]);
  expect(cache.restore).not.toHaveBeenCalled();
});

test.each([
  [onPreBuild, true, "keep-artwork: restored podcast artwork"],
  [onPreBuild, false, "keep-artwork: no podcast artwork to restore"],
  [onPostBuild, true, "keep-artwork: saved podcast artwork"],
  [onPostBuild, false, "keep-artwork: no podcast artwork to save"],
])("says whether there was any", async (event, found, message) => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});

  await event({ utils: { cache: cacheOf(found) } });

  expect(log.mock.calls).toEqual([[message]]);
  log.mockRestore();
});
