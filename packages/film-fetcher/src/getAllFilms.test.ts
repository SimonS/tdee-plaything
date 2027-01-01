import getAllFilms from "./getAllFilms";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every film, latest watched first, with what an entry shows and the post date and database ID that order the lifelog", async () => {
  const queries = recordQueries(emptyPage("films"));

  await getAllFilms();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "films",
      arguments: {
        where: "{ orderby: { field: DATE_WATCHED, order: DESC } }",
        first: "100",
        after: '""',
      },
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
    },
  ]);
});
