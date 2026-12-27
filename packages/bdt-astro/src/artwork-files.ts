import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { APIRoute } from "astro";

export const artworkFilePaths = (files: string[], dir: string) =>
  files.map((file) => ({ params: { file }, props: { path: join(dir, file) } }));

export const GET: APIRoute<{ path: string }> = async ({ props }) =>
  new Response(await readFile(props.path), {
    headers: { "content-type": "image/avif" },
  });
