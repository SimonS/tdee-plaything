import type { GetStaticPaths } from "astro";
import { byDay } from "@data-wranglers/lifelog";
import { summarisePodcast } from "@data-wranglers/summaries";
import siteData from "../../../data/siteData";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { podcasts } = await siteData();
  return dayFilePaths(byDay(podcasts.map(summarisePodcast)));
}) satisfies GetStaticPaths;
