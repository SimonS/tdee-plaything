import type { GetStaticPaths } from "astro";
import { artworkFilePaths } from "../../artwork-files";
import { ARTWORK_DIR } from "../../data/artwork";
import siteData from "../../data/siteData";

export { GET } from "../../artwork-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { artworkFiles } = await siteData();
  return artworkFilePaths(artworkFiles, ARTWORK_DIR);
}) satisfies GetStaticPaths;
