import type { GetStaticPaths } from "astro";
import getAllFilms, { filmDays } from "@film-fetcher/getAllFilms";
import { dayFilePaths } from "../../../day-files";

export { GET } from "../../../day-files";

export const getStaticPaths = (async () => {
  global.films = global.films ?? (await getAllFilms());
  return dayFilePaths(filmDays(global.films));
}) satisfies GetStaticPaths;
