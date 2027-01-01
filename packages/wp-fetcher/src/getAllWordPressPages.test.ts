import getAllWordPressPages from "./getAllWordPressPages";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every page marked for the playground, with its title, content and slug", async () => {
  const queries = recordQueries(emptyPage("pages"));

  await getAllWordPressPages();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "pages",
      arguments: {
        where: '{ playground: "true" }',
        first: "100",
        after: '""',
      },
      fields: ["id", "title", "content", "slug"],
    },
  ]);
});
