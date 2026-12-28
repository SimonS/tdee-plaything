import type {
  Day,
  Film,
  FilmSummary,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import getFilms from "./getFilms";
import { daysOf, groupBy } from "@tdee/data-wranglers/src/collections";
import { summariseFilm } from "@tdee/data-wranglers/src/summaries";

interface GraphQLMeta {
  hasNextPage: boolean;
  endCursor: string;
}

const getAllFilms = async () => {
  let morePages = true;
  let allFilms: WithPostOrder<Film>[] = [];
  let next;

  while (morePages) {
    const {
      films,
      meta,
    }: {
      films: WithPostOrder<Film>[];
      meta: GraphQLMeta;
    } = await getFilms(next, "100");

    allFilms = [...allFilms, ...films];
    morePages = meta.hasNextPage;
    next = meta.endCursor;
  }

  return allFilms;
};

const byWatchedDate = (a: Film, b: Film) =>
  a.watchedDate < b.watchedDate ? -1 : 1;

export const filmDays = (films: Film[]): Day<FilmSummary>[] =>
  daysOf(groupBy([...films].sort(byWatchedDate), "watchedDate"), summariseFilm);

export default getAllFilms;
