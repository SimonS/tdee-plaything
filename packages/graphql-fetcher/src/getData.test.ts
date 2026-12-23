import getData from "./getData";
import nock from "nock";
import { emptyPage, normalised, recordQueries } from "./test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("with no additional parameters, returns most recent podcasts and basic meta object", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        podcasts: {
          nodes: [
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
          ],
          pageInfo: {
            endCursor: "123",
            startCursor: "321",
            hasNextPage: true,
            hasPreviousPage: false,
          },
        },
      },
    });

  const nodeName = "podcasts";
  const whereClause = "{ orderby: { field: LISTEN_DATE, order: DESC } }";
  const fields = [
    "listenDate",
    "podcastTitle",
    "content(format: RENDERED)",
    "overcastURL",
    "feedURL",
    "episodeURL",
    "feedTitle",
    "feedImage",
  ];

  interface Podcast {
    podcastTitle: string;
  }

  const { data, meta } = await getData<Podcast>(nodeName, fields, {
    where: whereClause,
  });

  expect(data).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("make where optional", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        podcasts: {
          nodes: [
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
            {
              listenDate: "2020-01-01",
              podcastTitle: "Podcast title",
              overcastURL: "overcastURL",
              feedURL: "feedURL",
              episodeURL: "episodeURL",
              feedTitle: "feedTitle",
              feedImage: "feedImage.jpg",
            },
          ],
          pageInfo: {
            endCursor: "123",
            startCursor: "321",
            hasNextPage: true,
            hasPreviousPage: false,
          },
        },
      },
    });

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
  ];

  interface Podcast {
    podcastTitle: string;
  }

  const { data, meta } = await getData<Podcast>(nodeName, fields);

  expect(data).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("asks for the node's fields and page info, ten from the start, when given nothing else", async () => {
  const queries = recordQueries(emptyPage("podcasts"));

  await getData("podcasts", ["listenDate", "content(format: RENDERED)"]);

  expect(queries.map(normalised)).toEqual([
    normalised(`{
      podcasts(first: 10, after: "") {
        nodes {
          listenDate
          content(format: RENDERED)
        }
        pageInfo {
          endCursor
          startCursor
          hasNextPage
          hasPreviousPage
        }
      }
    }`),
  ]);
});

test("sends the where clause, page size and cursor it's given", async () => {
  const queries = recordQueries(emptyPage("podcasts"));

  await getData("podcasts", ["listenDate"], {
    where: "{ orderby: { field: LISTEN_DATE, order: DESC } }",
    first: "5",
    after: "cursor-123",
  });

  expect(queries.map(normalised)).toEqual([
    normalised(`{
      podcasts(
        where: { orderby: { field: LISTEN_DATE, order: DESC } }
        first: 5
        after: "cursor-123"
      ) {
        nodes {
          listenDate
        }
        pageInfo {
          endCursor
          startCursor
          hasNextPage
          hasPreviousPage
        }
      }
    }`),
  ]);
});

test("names the node when the response doesn't have it", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, { data: { posts: { nodes: [], pageInfo: {} } } });

  await expect(getData("podcasts", ["podcastTitle"])).rejects.toThrow(
    /podcasts/,
  );
});
