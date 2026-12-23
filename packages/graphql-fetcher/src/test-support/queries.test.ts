import { normalised, requestedNode } from "./queries";

test("normalises a query to graphql's printed form, whatever its spacing", () => {
  expect(normalised("{films(first:10){nodes{filmTitle}}}")).toBe(
    "{\n  films(first: 10) {\n    nodes {\n      filmTitle\n    }\n  }\n}",
  );
});

test("reads the node, its arguments and the fields of its nodes, wherever nodes sits", () => {
  expect(
    requestedNode(`{
      films(where: { orderby: { field: DATE_WATCHED, order: DESC } }, first: 10) {
        pageInfo {
          endCursor
        }
        nodes {
          filmTitle
          meta {
            image
          }
        }
      }
    }`),
  ).toEqual({
    node: "films",
    arguments: {
      where: "{ orderby: { field: DATE_WATCHED, order: DESC } }",
      first: "10",
    },
    fields: ["filmTitle", "meta { image }"],
  });
});

test("reads a node with no arguments and no selections as having none", () => {
  expect(requestedNode("{ pages }")).toEqual({
    node: "pages",
    arguments: {},
    fields: [],
  });
});

test.each([
  ["a mutation", "mutation { films { nodes { filmTitle } } }"],
  [
    "two operations",
    "{ films { nodes { filmTitle } } } { podcasts { nodes { feedTitle } } }",
  ],
  ["a fragment", "fragment Titles on Film { filmTitle }"],
])("refuses %s", (_, query) => {
  expect(() => requestedNode(query)).toThrow(/single query/);
});

test.each([
  [
    "a second top-level field",
    "{ films { nodes { filmTitle } } podcasts { nodes { feedTitle } } }",
  ],
  ["an inline fragment", "{ ... on Query { films { nodes { filmTitle } } } }"],
])("refuses a query with %s", (_, query) => {
  expect(() => requestedNode(query)).toThrow(/single top-level field/);
});
