import type { Film, WithPostOrder } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllFilms = () =>
  getAllNodes<WithPostOrder<Film>>({
    name: "films",
    where: "{ orderby: { field: DATE_WATCHED, order: DESC } }",
    fields: [
      "watchedDate",
      "filmTitle",
      "year",
      "rating",
      "reviewLink",
      "content",
      "meta { image runtime original_language }",
      "date",
      "databaseId",
    ],
  });

export default getAllFilms;
