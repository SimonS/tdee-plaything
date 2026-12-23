import getActivities from "./getActivities";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());
afterEach(() => nock.cleanAll());

const makeResponse = (nodes: object[] = [], hasNextPage = false) => ({
  data: {
    exercises: {
      nodes,
      pageInfo: {
        endCursor: "cursor-end",
        startCursor: "cursor-start",
        hasNextPage,
        hasPreviousPage: false,
      },
    },
  },
});

test("returns activities and page info", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(
      200,
      makeResponse([
        {
          title: "Morning Run",
          activityType: "Run",
          distanceMeters: 5012.3,
          movingTimeSeconds: 1620,
          startDateLocalIso: "2024-03-15T07:30:00",
        },
      ]),
    );

  const { activities, meta } = await getActivities();

  expect(activities).toHaveLength(1);
  expect(activities[0]?.title).toBe("Morning Run");
  expect(activities[0]?.activityType).toBe("Run");
  expect(meta.hasNextPage).toBe(false);
});

test("passes 'after' cursor to GraphQL query", async () => {
  const after = "cursor-123";

  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql", (body) => body.query.includes(after))
    .reply(200, makeResponse([]));

  const { meta } = await getActivities(after);

  expect(meta.hasPreviousPage).toBe(false);
});

test("asks for ten exercises, latest started first, with what an entry shows", async () => {
  const queries = recordQueries(emptyPage("exercises"));

  await getActivities();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "exercises",
      arguments: {
        where: "{ orderby: { field: START_DATE_LOCAL_ISO, order: DESC } }",
        first: "10",
        after: '""',
      },
      fields: [
        "sourceId",
        "title",
        "activityType",
        "distanceMeters",
        "movingTimeSeconds",
        "startDateLocalIso",
        "mapSummaryPolyline",
      ],
    },
  ]);
});
