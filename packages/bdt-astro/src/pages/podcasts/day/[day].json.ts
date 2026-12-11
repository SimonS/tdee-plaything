import type { GetStaticPaths } from "astro";
import getAllPodcasts, { podcastDays } from "@podcast-fetcher/getAllPodcasts";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

export const getStaticPaths = (async () => {
  global.podcasts = global.podcasts ?? (await getAllPodcasts(false));
  return dayFilePaths(podcastDays(global.podcasts));
}) satisfies GetStaticPaths;
