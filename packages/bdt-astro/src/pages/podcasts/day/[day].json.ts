import type { GetStaticPaths } from "astro";
import { podcastDays } from "@podcast-fetcher/getAllPodcasts";
import siteData from "../../../data/siteData";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

export const getStaticPaths = (async () => {
  const { podcasts } = await siteData();
  return dayFilePaths(podcastDays(podcasts));
}) satisfies GetStaticPaths;
