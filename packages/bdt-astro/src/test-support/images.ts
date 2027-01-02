import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nock from "nock";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

export const imageOf = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#336699" } });

export const sizesIn = (dir: string, files: string[]) =>
  Promise.all(
    files.map(async (file) => {
      const { format, compression, width, height } = await sharp(
        await readFile(join(dir, file)),
      ).metadata();
      return { format, compression, width, height };
    }),
  );

export const useImageFolder = (): (() => string) => {
  let parent: string;

  beforeAll(() => nock.disableNetConnect());
  afterAll(() => nock.enableNetConnect());

  beforeEach(async () => {
    parent = await mkdtemp(join(tmpdir(), "images-"));
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    nock.cleanAll();
    vi.restoreAllMocks();
    await rm(parent, { recursive: true });
  });

  return () => join(parent, "copies");
};
