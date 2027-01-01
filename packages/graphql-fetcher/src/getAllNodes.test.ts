import nock from "nock";
import getAllNodes from "./getAllNodes";
import {
  emptyPage,
  normalised,
  recordQueries,
  requestedNode,
} from "./test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

const pageOf = (titles: string[], endCursor: string, hasNextPage: boolean) => ({
  films: {
    nodes: titles.map((filmTitle) => ({ filmTitle })),
    pageInfo: {
      endCursor,
      startCursor: "start",
      hasNextPage,
      hasPreviousPage: false,
    },
  },
});

test("asks for the connection's fields and page info, a hundred from the start, when given nothing else", async () => {
  const queries = recordQueries(emptyPage("films"));

  await getAllNodes({ name: "films", fields: ["filmTitle", "meta { image }"] });

  expect(queries.map(normalised)).toEqual([
    normalised(`{
      films(first: 100, after: "") {
        nodes {
          filmTitle
          meta {
            image
          }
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

test("returns every page's nodes in order, asking for each page after the one before, with the same filter and page size", async () => {
  const queries = [
    recordQueries(pageOf(["One", "Two"], "cursor-1", true)),
    recordQueries(pageOf(["Three", "Four"], "cursor-2", true)),
    recordQueries(pageOf(["Five"], "cursor-3", false)),
  ];

  const films = await getAllNodes<{ filmTitle: string }>({
    name: "films",
    fields: ["filmTitle"],
    where: "{ orderby: { field: DATE_WATCHED, order: DESC } }",
    pageSize: 2,
  });

  expect(films.map(({ filmTitle }) => filmTitle)).toEqual([
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
  ]);
  expect(queries.flat().map((query) => requestedNode(query).arguments)).toEqual(
    ['""', '"cursor-1"', '"cursor-2"'].map((after) => ({
      where: "{ orderby: { field: DATE_WATCHED, order: DESC } }",
      first: "2",
      after,
    })),
  );
});

test("returns nothing from a connection with no nodes", async () => {
  recordQueries(emptyPage("films"));

  expect(await getAllNodes({ name: "films", fields: ["filmTitle"] })).toEqual(
    [],
  );
});

test("fails when a later page can't be fetched, rather than returning the pages before it", async () => {
  recordQueries(pageOf(["One"], "cursor-1", true));
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(500, "Internal Server Error");

  await expect(
    getAllNodes({ name: "films", fields: ["filmTitle"] }),
  ).rejects.toThrow("Internal Server Error");
});

test("names the connection when the response doesn't have it", async () => {
  recordQueries(emptyPage("posts"));

  await expect(
    getAllNodes({ name: "films", fields: ["filmTitle"] }),
  ).rejects.toThrow("GraphQL response has no films");
});
