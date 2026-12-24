import type {
  Day,
  Podcast,
  PodcastSummary,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import getPodcasts from "./getPodcasts";
import { daysOf, groupBy } from "@tdee/data-wranglers/src/collections";
import { summarisePodcast } from "@tdee/data-wranglers/src/summaries";

interface GraphQLMeta {
  hasNextPage: boolean;
  endCursor: string;
}

export const getAllPodcasts = async () => {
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

const sortPodcasts = (podcasts: Podcast[]) => {
  // Stryker disable next-line EqualityOperator: only listens at the same moment tie, and their order is unspecified
  podcasts.sort((a, b) => (a.listenDate < b.listenDate ? -1 : 1));
  return podcasts;
};

type GroupedPodcasts = {
  [key: string]: Podcast[];
};

const groupPodcastsByDate = (podcasts: Podcast[]) =>
  groupBy(
    podcasts.map((pod) => ({
      ...pod,
      listenDate: pod.listenDate.split("T")[0]!,
    })),
    "listenDate",
  );

const aggregateData = <T>(data: { [key: string]: T[] }) =>
  Object.entries(data).map(([day, items]) => ({
    day,
    value: items.length,
  }));

const aggregatePodcasts = (groupedPodcasts: GroupedPodcasts) =>
  aggregateData(groupedPodcasts);

const podcastDays = (podcasts: Podcast[]): Day<PodcastSummary>[] =>
  daysOf(groupPodcastsByDate(sortPodcasts([...podcasts])), summarisePodcast);

export { groupPodcastsByDate, aggregatePodcasts, sortPodcasts, podcastDays };

export default getAllPodcasts;
