import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { GET, artworkFilePaths } from "./artwork-files";

test("gives each copy a path named for its file, and where to read it", () => {
  expect(
    artworkFilePaths(["show-224.avif", "show-320.avif"], "covers"),
  ).toEqual([
    {
      params: { file: "show-224.avif" },
      props: { path: join("covers", "show-224.avif") },
    },
    {
      params: { file: "show-320.avif" },
      props: { path: join("covers", "show-320.avif") },
    },
  ]);
});

test("serves a copy's bytes as an AVIF", async () => {
  const dir = await mkdtemp(join(tmpdir(), "artwork-files-"));
  const path = join(dir, "show-224.avif");
  const bytes = Buffer.from([0, 255, 128, 10]);
  await writeFile(path, bytes);

  const response = await GET({ props: { path } } as Parameters<typeof GET>[0]);

  await rm(dir, { recursive: true });
  expect(response.headers.get("content-type")).toBe("image/avif");
  expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
});
