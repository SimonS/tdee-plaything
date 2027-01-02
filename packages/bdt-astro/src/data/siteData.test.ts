import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nock from "nock";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vitest";
import { countsOf } from "@data-wranglers/collections.ts";
import {
  filmDays,
  podcastDays,
  summarisePodcast,
} from "@data-wranglers/summaries.ts";
import { dayFilePaths } from "../day-files";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "site-data-"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  nock("https://covers.example.com").get("/show.jpg").reply(404);
});

afterEach(async () => {
  await rm(dir, { recursive: true });
  nock.cleanAll();
  vi.restoreAllMocks();
});

const loadSiteData = async () => {
  vi.resetModules();
  vi.doMock("./artwork", async (importOriginal) => ({
    ...(await importOriginal<typeof import("./artwork")>()),
    ARTWORK_DIR: join(dir, "artwork"),
  }));
  vi.doMock("./post-images", async (importOriginal) => ({
    ...(await importOriginal<typeof import("./post-images")>()),
    POST_IMAGES_DIR: join(dir, "post-images"),
  }));
  return (await import("./siteData")).default;
};

const weighin = {
  weighinTime: "2022-03-09T08:00:00+0000",
  weight: 70,
  bodyFatPercentage: 20,
};

const film = {
  watchedDate: "2022-03-06",
  filmTitle: "A film",
  year: 2015,
  rating: 4,
  reviewLink: "https://example.com/review",
  content: "",
  meta: { image: "poster.jpg", runtime: 95, original_language: "en" },
};

const podcast = {
  listenDate: "2022-03-08T20:35:16.000Z",
  podcastTitle: "An episode",
  content: "",
  overcastURL: "https://overcast.fm/+abc",
  feedURL: "https://example.com/feed",
  episodeURL: "https://example.com/episode",
  feedTitle: "A feed",
  feedImage: "https://covers.example.com/show.jpg",
};

const activity = {
  title: "Lunch Walk",
  activityType: "Walk",
  startDateLocalIso: "2022-03-09T12:10:00Z",
};

const shortWalk = {
  title: null,
  slug: "a-short-walk",
  date: "2022-03-07T09:00:00",
  content: "<p>A short walk.</p>",
  tags: { nodes: [] },
  categories: { nodes: [] },
  postFormats: { nodes: [] },
};

const nodesByDataset: Record<string, object[]> = {
  weighins: [{ ...weighin, date: "2022-03-09T08:05:00", databaseId: 3 }],
  films: [{ ...film, date: "2022-03-10T09:00:00", databaseId: 1 }],
  podcasts: [{ ...podcast, date: "2022-03-08T21:00:00", databaseId: 2 }],
  exercises: [{ ...activity, date: "2022-03-09T13:00:00", databaseId: 4 }],
  posts: [shortWalk],
  pages: [],
};

const datasetOf = (query: string) => query.match(/{\s*(\w+)\s*\(/)?.[1] ?? "";

const pageOf = (dataset: string, nodes = nodesByDataset[dataset]) => ({
  data: {
    [dataset]: {
      nodes,
      pageInfo: {
        endCursor: "end",
        hasNextPage: false,
      },
    },
  },
});

const picture = () =>
  sharp({
    create: { width: 9, height: 9, channels: 3, background: "#336699" },
  })
    .png()
    .toBuffer();

const serveSite = (logged: Record<string, object[]> = {}) => {
  const queries: string[] = [];
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .times(6)
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      queries.push(query);
      const dataset = datasetOf(query);
      return pageOf(dataset, logged[dataset]);
    });
  return queries;
};

test("builds the lifelog from the weigh-ins, films, podcasts and activities, without asking for content nodes", async () => {
  const queries = serveSite();
  const siteData = await loadSiteData();

  const { lifelog } = await siteData();

  expect(lifelog).toEqual([
    { day: "2022-03-09", kind: "activity", entry: activity },
    { day: "2022-03-09", kind: "weighin", entry: weighin },
    {
      day: "2022-03-08",
      kind: "podcast",
      entry: { ...podcast, feedImage: "" },
    },
    { day: "2022-03-06", kind: "film", entry: film },
  ]);
  expect(queries.map(datasetOf).sort()).toEqual(
    ["exercises", "films", "pages", "podcasts", "posts", "weighins"].sort(),
  );
  expect(queries.join("\n")).not.toContain("contentNodes");
});

test("gives podcasts, and their entries in the lifelog, no artwork when it can't be fetched", async () => {
  serveSite();
  const siteData = await loadSiteData();

  const { podcasts, artworkFiles, lifelog } = await siteData();

  expect(podcasts).toEqual([
    {
      day: "2022-03-08",
      kind: "podcast",
      entry: { ...podcast, feedImage: "" },
    },
  ]);
  expect(artworkFiles).toEqual([]);
  expect(JSON.stringify(lifelog)).not.toContain("covers.example.com");
});

test("gives podcasts, their summaries and their entries in the lifelog copies of artwork it can fetch", async () => {
  nock.cleanAll();
  nock("https://covers.example.com")
    .get("/show.jpg")
    .reply(200, await picture());
  serveSite();
  const siteData = await loadSiteData();

  const { podcasts, artworkFiles, lifelog } = await siteData();

  expect(artworkFiles).toHaveLength(3);
  const artwork = {
    feedImage: `/artwork/${artworkFiles[1]}`,
    feedImageSrcSet: expect.stringContaining(`/artwork/${artworkFiles[2]}`),
  };
  expect(podcasts.map(({ entry }) => entry)).toEqual([
    expect.objectContaining(artwork),
  ]);
  expect(podcasts.map(summarisePodcast)).toEqual([
    expect.objectContaining(artwork),
  ]);
  expect(lifelog.map(({ entry }) => entry)).toContainEqual(
    expect.objectContaining(artwork),
  );
});

const postedAt = (hour: number) => ({
  date: `2022-07-20T${hour}:00:00`,
  databaseId: hour,
});

test("gives the films, podcasts and activities newest first, each with its day, whatever order they arrive in", async () => {
  const filmOn = (watchedDate: string, filmTitle: string) => ({
    ...film,
    watchedDate,
    filmTitle,
  });
  const heardAt = (listenDate: string) => ({
    ...podcast,
    listenDate,
    feedImage: "",
  });
  const startedAt = (startDateLocalIso: string) => ({
    ...activity,
    startDateLocalIso,
  });
  serveSite({
    films: [
      { ...filmOn("2022-07-10", "Logged first"), ...postedAt(10) },
      { ...filmOn("2022-07-11", "The next day"), ...postedAt(12) },
      { ...filmOn("2022-07-10", "Logged second"), ...postedAt(11) },
    ],
    podcasts: [
      { ...heardAt("2022-07-10T08:00:00.000Z"), ...postedAt(10) },
      { ...heardAt("2022-07-11T08:00:00.000Z"), ...postedAt(11) },
      { ...heardAt("2022-07-10T09:00:00.000Z"), ...postedAt(12) },
    ],
    exercises: [
      { ...startedAt("2022-07-10T23:30:00Z"), ...postedAt(10) },
      { ...startedAt("2022-07-11T07:00:00Z"), ...postedAt(11) },
      { ...startedAt("2022-07-10T07:00:00Z"), ...postedAt(12) },
    ],
  });
  const siteData = await loadSiteData();

  const { films, podcasts, activities } = await siteData();

  expect(films).toEqual([
    {
      day: "2022-07-11",
      kind: "film",
      entry: filmOn("2022-07-11", "The next day"),
    },
    {
      day: "2022-07-10",
      kind: "film",
      entry: filmOn("2022-07-10", "Logged second"),
    },
    {
      day: "2022-07-10",
      kind: "film",
      entry: filmOn("2022-07-10", "Logged first"),
    },
  ]);
  expect(podcasts).toEqual([
    {
      day: "2022-07-11",
      kind: "podcast",
      entry: heardAt("2022-07-11T08:00:00.000Z"),
    },
    {
      day: "2022-07-10",
      kind: "podcast",
      entry: heardAt("2022-07-10T09:00:00.000Z"),
    },
    {
      day: "2022-07-10",
      kind: "podcast",
      entry: heardAt("2022-07-10T08:00:00.000Z"),
    },
  ]);
  expect(activities).toEqual([
    {
      day: "2022-07-11",
      kind: "activity",
      entry: startedAt("2022-07-11T07:00:00Z"),
    },
    {
      day: "2022-07-10",
      kind: "activity",
      entry: startedAt("2022-07-10T23:30:00Z"),
    },
    {
      day: "2022-07-10",
      kind: "activity",
      entry: startedAt("2022-07-10T07:00:00Z"),
    },
  ]);
});

test("puts a listen either side of a summer midnight in London on its own day, in the list, the day files, the heatmap and the lifelog", async () => {
  const heardAt = (listenDate: string, podcastTitle: string) => ({
    ...podcast,
    listenDate,
    podcastTitle,
    feedImage: "",
  });
  serveSite({
    podcasts: [
      { ...heardAt("2022-07-10T22:59:59.000Z", "Before"), ...postedAt(10) },
      { ...heardAt("2022-07-10T23:00:00.000Z", "After"), ...postedAt(11) },
    ],
  });
  const siteData = await loadSiteData();

  const { podcasts, lifelog } = await siteData();

  const shown = (day: string, podcastTitle: string) => ({
    day,
    podcastTitle,
    episodeURL: "https://example.com/episode",
    feedTitle: "A feed",
    feedImage: "",
  });
  expect(podcasts.map(summarisePodcast)).toEqual([
    shown("2022-07-11", "After"),
    shown("2022-07-10", "Before"),
  ]);
  const days = podcastDays(podcasts);
  expect(dayFilePaths(days)).toEqual([
    {
      params: { day: "2022-07-11" },
      props: { entries: [shown("2022-07-11", "After")] },
    },
    {
      params: { day: "2022-07-10" },
      props: { entries: [shown("2022-07-10", "Before")] },
    },
  ]);
  expect(countsOf(days)).toEqual([
    { day: "2022-07-11", value: 1 },
    { day: "2022-07-10", value: 1 },
  ]);
  expect(lifelog.filter(({ kind }) => kind === "podcast")).toEqual(podcasts);
});

test("gives a film's day, and whether it has a review, with only the fields an entry shows", async () => {
  const reviewed = {
    ...film,
    filmTitle: "Reviewed",
    content: "<p>Thoughts</p>",
  };
  serveSite({
    films: [
      { ...film, ...postedAt(10) },
      { ...reviewed, ...postedAt(11) },
    ],
  });
  const siteData = await loadSiteData();

  const { films } = await siteData();

  const shown = {
    day: "2022-03-06",
    filmTitle: "A film",
    year: 2015,
    rating: 4,
    reviewLink: "https://example.com/review",
    hasReview: false,
    meta: { image: "poster.jpg" },
  };
  expect(filmDays(films)).toEqual([
    {
      day: "2022-03-06",
      entries: [{ ...shown, filmTitle: "Reviewed", hasReview: true }, shown],
    },
  ]);
});

test("fetches every dataset at the same time", async () => {
  const inFlight = new Set<string>();
  let mostInFlight = 0;
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .times(6)
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const dataset = datasetOf(query);
      inFlight.add(dataset);
      mostInFlight = Math.max(mostInFlight, inFlight.size);
      await new Promise((resolve) => setTimeout(resolve, 50));
      inFlight.delete(dataset);
      return pageOf(dataset);
    });
  const siteData = await loadSiteData();

  await siteData();

  expect(mostInFlight).toBe(6);
});

test("fetches each dataset once, however many pages ask for it", async () => {
  serveSite();
  const siteData = await loadSiteData();

  const [first, second] = await Promise.all([siteData(), siteData()]);

  expect(second).toBe(first);
  expect(nock.isDone()).toBe(true);
});

test("fails when any dataset fails to fetch", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .times(6)
    .reply(async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const dataset = datasetOf(query);
      return dataset === "films"
        ? [500, "Internal Server Error"]
        : [200, pageOf(dataset)];
    });
  const siteData = await loadSiteData();

  await expect(siteData()).rejects.toThrow("Internal Server Error");
});

test("gives the weight chart its weigh-ins with their average", async () => {
  serveSite();
  const siteData = await loadSiteData();

  const { weighins } = await siteData();

  expect(weighins).toEqual([{ ...weighin, rollingAverage: 70 }]);
});

test("gives the Posts ready to show", async () => {
  serveSite();
  const siteData = await loadSiteData();

  const { writing } = await siteData();

  expect(writing).toMatchObject([
    { name: "A short walk.", address: "/writing/a-short-walk/" },
  ]);
});

test("shows copies of the images in Posts", async () => {
  nock("https://photos.example.com")
    .get("/canal.png")
    .reply(200, await picture());
  serveSite({
    posts: [
      {
        ...shortWalk,
        content: '<img src="https://photos.example.com/canal.png">',
      },
    ],
  });
  const siteData = await loadSiteData();

  const { writing, postImageFiles } = await siteData();

  expect(postImageFiles).toHaveLength(1);
  expect(writing[0]!.html).toContain(
    `src="/writing/images/${postImageFiles[0]}"`,
  );
});
