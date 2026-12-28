import getWeighins from "./getWeighins";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("with no additional parameters, returns most recent weighins and basic meta object", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        weighins: {
          nodes: [
            {
              bodyFatPercentage: 18,
              weighinTime: "2022-01-18T08:00:00+0000",
              weight: 80,
            },
            {
              bodyFatPercentage: 20,
              weighinTime: "2022-01-17T08:00:00+0000",
              weight: 71,
            },
            {
              bodyFatPercentage: 21,
              weighinTime: "2022-01-15T08:00:00+0000",
              weight: 75,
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
  const { weighins, meta } = await getWeighins();

  expect(weighins).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("sends the cursor it's given", async () => {
  const queries = recordQueries(emptyPage("weighins"));

  await getWeighins("cursor-123");

  expect(queries.map(requestedNode)).toMatchObject([
    { arguments: { after: '"cursor-123"' } },
  ]);
});

test("asks for ten weigh-ins with their readings and the post date and database ID that order the lifelog, in no particular order, as ordering by weigh-in time leaves out those without one", async () => {
  const queries = recordQueries(emptyPage("weighins"));

  await getWeighins();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "weighins",
      arguments: { first: "10", after: '""' },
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
