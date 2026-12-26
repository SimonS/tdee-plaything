import getAllPodcasts, {
  groupPodcastsByDate,
  aggregatePodcasts,
  sortPodcasts,
  podcastDays,
} from "./getAllPodcasts";
import nock from "nock";
import type { Podcast } from "@tdee/types/src/bdt";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

const generatePodcastCollection = (num: number, reverse = false): Podcast[] =>
  Array(num)
    .fill("")
    .map((_, i) => ({
      listenDate: `2020-01-0${reverse ? num - i : i + 1}T000000`,
      podcastTitle: `Podcast title ${i}`,
      overcastURL: "overcastURL",
      feedURL: "feedURL",
      episodeURL: "episodeURL",
      feedTitle: "feedTitle",
      feedImage: "feedImage.jpg",
      content: "",
    }));

const buildPodcastsResponse = (
  num: number,
  hasNextPage = false,
  reverse = false,
) => ({
  data: {
    podcasts: {
      nodes: generatePodcastCollection(num, reverse),
      pageInfo: {
        endCursor: "123",
        startCursor: "321",
        hasNextPage,
        hasPreviousPage: false,
      },
    },
  },
});

test("getAllPodcasts works with a single page", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, buildPodcastsResponse(3));

  const podcasts = await getAllPodcasts();

  expect(podcasts).toHaveLength(3);
});

test("getAllPodcasts returns aggregate of many pages", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .persist() // persist interceptor to catch infinite loops
    .post("/graphql")
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const after = query.match(/after: "(\w*)"/)?.[1] ?? "";

      if (after === "") return buildPodcastsResponse(1, true);

      return buildPodcastsResponse(1);
    });

  const podcasts = await getAllPodcasts();

  expect(podcasts).toHaveLength(2);
});

test("getAllPodcasts paginates 500 at a time", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .persist() // persist interceptor to catch infinite loops
    .post("/graphql")
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const after = query.match(/after: "(\w*)"/)?.[1] ?? "";
      const first = query.match(/first: (\d*)/)?.[1] ?? "";

      if (after === "") return buildPodcastsResponse(parseInt(first, 10), true);

      return buildPodcastsResponse(parseInt(first, 10));
    });

  const podcasts = await getAllPodcasts();

  expect(podcasts).toHaveLength(1000);
});

test("sortPodcasts sorts podcasts", () => {
  const retrievedPodcasts = generatePodcastCollection(3, true);

  const sorted = sortPodcasts(retrievedPodcasts);

  expect(sorted[0]?.listenDate).toEqual("2020-01-01T000000");
});

test("groupByDate groups podcasts by date", () => {
  const retrievedPodcasts = generatePodcastCollection(3);

  const grouped = groupPodcastsByDate(retrievedPodcasts);

  expect(grouped["2020-01-01"]?.[0]?.podcastTitle).toEqual("Podcast title 0");
});

test("aggregatePodcasts gets listen counts for a day", () => {
  const retrievedPodcasts = generatePodcastCollection(3);

  const aggregated = aggregatePodcasts(groupPodcastsByDate(retrievedPodcasts));

  expect(aggregated[0]).toMatchObject({ day: "2020-01-01", value: 1 });
});

test("podcastDays gives each day's listens in order, with only the fields an entry shows", () => {
  const listen = (listenDate: string, podcastTitle: string): Podcast => ({
    listenDate,
    podcastTitle,
    content: "<p>Show notes</p>",
    overcastURL: "https://overcast.fm/+abc",
    feedURL: "https://example.com/feed",
    episodeURL: "https://example.com/episode",
    feedTitle: "Feed",
    feedImage: "https://example.com/art.jpg",
    feedImageSrcSet: "/art-224.avif 224w",
  });

  const days = podcastDays([
    listen("2020-01-02T09:00:00", "Later on the second"),
    listen("2020-01-01T10:00:00", "Only on the first"),
    listen("2020-01-02T08:00:00", "Earlier on the second"),
  ]);

  const shown = (listenDate: string, podcastTitle: string) => ({
    listenDate,
    podcastTitle,
    episodeURL: "https://example.com/episode",
    feedTitle: "Feed",
    feedImage: "https://example.com/art.jpg",
    feedImageSrcSet: "/art-224.avif 224w",
  });
  expect(days).toEqual([
    { day: "2020-01-01", entries: [shown("2020-01-01", "Only on the first")] },
    {
      day: "2020-01-02",
      entries: [
        shown("2020-01-02", "Earlier on the second"),
        shown("2020-01-02", "Later on the second"),
      ],
    },
  ]);
});
