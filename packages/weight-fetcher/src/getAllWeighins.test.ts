import getAllWeighins from "./getAllWeighins";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every weigh-in with its readings and the post date and database ID that order the lifelog, in no particular order, as ordering by weigh-in time leaves out those without one", async () => {
  const queries = recordQueries(emptyPage("weighins"));

  await getAllWeighins();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "weighins",
      arguments: {
        first: "100",
        after: '""',
      },
      fields: [
        "weighinTime",
        "weight",
        "bodyFatPercentage",
        "date",
        "databaseId",
      ],
    },
  ]);
});
