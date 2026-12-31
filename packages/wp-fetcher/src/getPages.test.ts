import getPages, { getPage } from "./getPages";
import nock from "nock";
import {
  emptyPage,
  normalised,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("returns the pages and page info it's sent", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        pages: {
          nodes: [
            {
              id: "1",
              title: "page 1",
              content: "page 1 contents",
              slug: "page1",
            },
            {
              id: "2",
              title: "page 2",
              content: "page 2 contents",
              slug: "page2",
            },
            {
              id: "3",
              title: "page 3",
              content: "page 3 contents",
              slug: "page3",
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
  const { pages, meta } = await getPages();

  expect(pages).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("asks for only the pages marked for the playground after the cursor it's given", async () => {
  const queries = recordQueries(emptyPage("pages"));

  await getPages("cursor-123");

  expect(queries.map(requestedNode)).toMatchObject([
    {
      arguments: { where: '{ playground: "true" }', after: '"cursor-123"' },
    },
  ]);
});

test("asks for the first ten pages marked for the playground, with their title, content and slug", async () => {
  const queries = recordQueries(emptyPage("pages"));

  await getPages();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "pages",
      arguments: {
        where: '{ playground: "true" }',
        first: "10",
        after: '""',
      },
      fields: ["id", "title", "content", "slug"],
    },
  ]);
});

test("getPage asks for the page with the id it's given", async () => {
  const queries = recordQueries({ page: null });

  await getPage("cGFnZToxMjM=");

  expect(queries.map(normalised)).toEqual([
    normalised(`{
      page(id: "cGFnZToxMjM=") {
        id
        title
        content
        slug
      }
    }`),
  ]);
});

test("getPage takes an id and returns a single page", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        page: {
          id: "id",
          title: "title",
          content: "content",
        },
      },
    });
  const page = await getPage("id");

  expect(page.title).toEqual("title");
});
