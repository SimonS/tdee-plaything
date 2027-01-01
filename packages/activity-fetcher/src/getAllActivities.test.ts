import getAllActivities from "./getAllActivities";
import nock from "nock";
import {
  emptyPage,
  recordQueries,
  requestedNode,
} from "@tdee/graphql-fetcher/src/test-support/queries";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("asks for every exercise, latest started first, with what an entry shows and the post date and database ID that order the lifelog", async () => {
  const queries = recordQueries(emptyPage("exercises"));

  await getAllActivities();

  expect(queries.map(requestedNode)).toEqual([
    {
      node: "exercises",
      arguments: {
        where: "{ orderby: { field: START_DATE_LOCAL_ISO, order: DESC } }",
        first: "100",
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
        "date",
        "databaseId",
      ],
    },
  ]);
});
