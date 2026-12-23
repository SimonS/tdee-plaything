import getPosts from "./getPosts";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());
afterEach(() => nock.cleanAll());

const mockPost = {
  id: "cG9zdDoxMjM=",
  title: "Jinteki.net Plugin: Jankteki",
  slug: "jinteki-net-plugin-jankteki",
  date: "2016-02-15T10:00:00",
  excerpt: "<p>A short excerpt.</p>",
  content: "<p>The full post content.</p>",
  tags: { nodes: [{ name: "Netrunner", slug: "netrunner" }] },
  categories: { nodes: [{ name: "Tech", slug: "tech" }] },
};

test("returns posts and meta with expected fields", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        posts: {
          nodes: [mockPost],
          pageInfo: {
            endCursor: "cursor123",
            startCursor: "cursor000",
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
      },
    });

  const { posts, meta } = await getPosts();

  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({
    id: mockPost.id,
    title: mockPost.title,
    slug: mockPost.slug,
    date: mockPost.date,
    excerpt: mockPost.excerpt,
    content: mockPost.content,
    tags: mockPost.tags,
    categories: mockPost.categories,
  });
  expect(meta.hasNextPage).toBe(false);
  expect(meta.endCursor).toBe("cursor123");
});

test("asks for ten posts, newest first, with their content and taxonomies", async () => {
  const queries = recordQueries(emptyPage("posts"));

  await getPosts();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "posts",
      arguments: {
        where: "{ orderby: { field: DATE, order: DESC } }",
        first: "10",
        after: '""',
      },
      fields: [
        "id",
        "title",
        "slug",
        "date",
        "excerpt",
        "content",
        "tags { nodes { name slug } }",
        "categories { nodes { name slug } }",
      ],
    },
  ]);
});

test("asks for the page size it's given", async () => {
  const queries = recordQueries(emptyPage("posts"));

  await getPosts(undefined, "25");

  expect(queries.map(requestedNode)).toMatchObject([
    { arguments: { first: "25" } },
  ]);
});

test("passes 'after' cursor to GraphQL query", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql", (body) => body.query.includes("cursor123"))
    .reply(200, {
      data: {
        posts: {
          nodes: [],
          pageInfo: {
            endCursor: "cursor456",
            startCursor: "cursor123",
            hasNextPage: false,
            hasPreviousPage: true,
          },
        },
      },
    });

  const { meta } = await getPosts("cursor123");

  expect(meta.hasPreviousPage).toBe(true);
  expect(nock.isDone()).toBe(true);
});
