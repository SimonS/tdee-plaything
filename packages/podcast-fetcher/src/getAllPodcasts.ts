import type { Podcast, WithPostOrder } from "@tdee/types/src/bdt";
import getPodcasts from "./getPodcasts";

interface GraphQLMeta {
  hasNextPage: boolean;
  endCursor: string;
}

const getAllPodcasts = async () => {
  let morePages = true;
  let allPodcasts: WithPostOrder<Podcast>[] = [];
  let next;

  while (morePages) {
    const {
      podcasts,
      meta,
    }: {
      podcasts: WithPostOrder<Podcast>[];
      meta: GraphQLMeta;
    } = await getPodcasts(next, "500");

    allPodcasts = [...allPodcasts, ...podcasts];
    morePages = meta.hasNextPage;
    next = meta.endCursor;
  }

  return allPodcasts;
};

export default getAllPodcasts;
