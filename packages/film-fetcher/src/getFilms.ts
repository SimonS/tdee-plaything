import type { PageInfo, Film, WithPostOrder } from "@tdee/types/src/bdt";
import getData from "@tdee/graphql-fetcher/src/getData";

export const whereClause = "{orderby: {field: DATE_WATCHED, order: DESC}}";

const getFilms = async (
  after?: string,
  first?: string,
): Promise<{ films: WithPostOrder<Film>[]; meta: PageInfo }> => {
  const nodeName = "films";
  const fields = [
    "watchedDate",
    "filmTitle",
    "year",
    "rating",
    "reviewLink",
    "content",
    "meta { image runtime original_language }", // I know, not pretty
    "date",
    "databaseId",
  ];

  const { data: films, meta } = await getData<WithPostOrder<Film>>(
    nodeName,
    fields,
    { after, where: whereClause, first: first ?? "10" },
  );

  return {
    films,
    meta,
  };
};

export default getFilms;
