import type { GetStaticPaths } from "astro";
import { imageFilePaths } from "../../image-files";
import { ARTWORK_DIR } from "../../data/artwork";
import siteData from "../../data/siteData";

export { GET } from "../../image-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { artworkFiles } = await siteData();
  return imageFilePaths(artworkFiles, ARTWORK_DIR);
}) satisfies GetStaticPaths;
