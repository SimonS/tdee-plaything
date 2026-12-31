import type { GetStaticPaths } from "astro";
import { filmDays } from "@data-wranglers/summaries";
import siteData from "../../../data/siteData";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

// Stryker disable next-line BlockStatement: only the Astro build calls it
export const getStaticPaths = (async () => {
  const { films } = await siteData();
  return dayFilePaths(filmDays(films));
}) satisfies GetStaticPaths;
