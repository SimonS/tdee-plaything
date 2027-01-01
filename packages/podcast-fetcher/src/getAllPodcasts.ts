import type { Podcast, WithPostOrder } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllPodcasts = () =>
  getAllNodes<WithPostOrder<Podcast>>({
    name: "podcasts",
    where: "{ orderby: { field: LISTEN_DATE, order: DESC } }",
    pageSize: 500,
    fields: [
      "listenDate",
      "podcastTitle",
      "content(format: RENDERED)",
      "overcastURL",
      "feedURL",
      "episodeURL",
      "feedTitle",
      "feedImage",
      "date",
      "databaseId",
    ],
  });

export default getAllPodcasts;
