import type { GetStaticPaths } from "astro";
import { podcastDays } from "@podcast-fetcher/getAllPodcasts";
import siteData from "../../../data/siteData";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { podcasts } = await siteData();
  return dayFilePaths(podcastDays(podcasts));
}) satisfies GetStaticPaths;
