import type { Film, WithPostOrder } from "@tdee/types/src/bdt";
import getFilms from "./getFilms";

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

export default getAllFilms;
