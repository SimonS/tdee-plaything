import getPodcasts from "./getPodcasts";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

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
  const { podcasts, meta } = await getPodcasts();

  expect(podcasts).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("accepts 'after' as a parameter and sends it to graphql", async () => {
  const after = "123";

  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql", (body) => {
      return body.query.indexOf(after) !== -1;
    })
    .reply(200, {
      data: {
        podcasts: {
          nodes: [],
          pageInfo: {
            endCursor: "123",
            startCursor: "321",
            hasNextPage: true,
            hasPreviousPage: true,
          },
        },
      },
    });

  const { meta } = await getPodcasts(after);

  expect(meta.hasPreviousPage).toBeTruthy();
});

test("asks for ten podcasts, latest listened first, with what an entry shows and the post date and database ID that order the lifelog", async () => {
  const queries = recordQueries(emptyPage("podcasts"));

  await getPodcasts();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "podcasts",
      arguments: {
        where: "{ orderby: { field: LISTEN_DATE, order: DESC } }",
        first: "10",
        after: '""',
      },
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
    },
  ]);
});
