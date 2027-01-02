import type { GetStaticPaths } from "astro";
import { imageFilePaths } from "../../../image-files";
import { POST_IMAGES_DIR } from "../../../data/post-images";
import siteData from "../../../data/siteData";

export { GET } from "../../../image-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { postImageFiles } = await siteData();
  return imageFilePaths(postImageFiles, POST_IMAGES_DIR);
}) satisfies GetStaticPaths;
