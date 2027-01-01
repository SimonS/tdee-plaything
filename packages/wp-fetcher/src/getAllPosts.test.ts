import getAllPosts from "./getAllPosts";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every post, twenty at a time, newest first, with its content, taxonomies and formats", async () => {
  const queries = recordQueries(emptyPage("posts"));

  await getAllPosts();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "posts",
      arguments: {
        where: "{ orderby: { field: DATE, order: DESC } }",
        first: "20",
        after: '""',
      },
      fields: [
        "id",
        "title",
        "slug",
        "date",
        "content",
        "tags { nodes { name slug } }",
        "categories { nodes { name slug } }",
        "postFormats { nodes { slug } }",
      ],
    },
  ]);
});
