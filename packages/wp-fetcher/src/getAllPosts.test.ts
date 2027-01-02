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

test("asks for every post, ten at a time, newest first, with its content, up to 50 tags, categories, formats and whether it's sticky", async () => {
  const queries = recordQueries(emptyPage("posts"));

  await getAllPosts();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "posts",
      arguments: {
        where: "{ orderby: { field: DATE, order: DESC } }",
        first: "10",
        after: '""',
      },
      fields: [
        "title",
        "slug",
        "date",
        "content",
        "tags(first: 50) { nodes { name slug } }",
        "categories { nodes { name slug } }",
        "postFormats { nodes { slug } }",
        "isSticky",
      ],
    },
  ]);
});
