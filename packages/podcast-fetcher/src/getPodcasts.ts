import type { PageInfo, Podcast, WithPostOrder } from "@tdee/types/src/bdt";
import getData from "@tdee/graphql-fetcher/src/getData";

export const whereClause = "{ orderby: { field: LISTEN_DATE, order: DESC } }";

const getPodcasts = async (
  after?: string,
  first?: string,
): Promise<{ podcasts: WithPostOrder<Podcast>[]; meta: PageInfo }> => {
  const nodeName = "podcasts";
  const fields = [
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
  ];

  const { data: podcasts, meta } = await getData<WithPostOrder<Podcast>>(
    nodeName,
    fields,
    { after, where: whereClause, first: first ?? "10" },
  );

  return {
    podcasts,
    meta,
  };
};

export default getPodcasts;
