import getAllPodcasts from "./getAllPodcasts";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every podcast, five hundred at a time, latest listened first, with what an entry shows and the post date and database ID that order the lifelog", async () => {
  const queries = recordQueries(emptyPage("podcasts"));

  await getAllPodcasts();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "podcasts",
      arguments: {
        where: "{ orderby: { field: LISTEN_DATE, order: DESC } }",
        first: "500",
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
