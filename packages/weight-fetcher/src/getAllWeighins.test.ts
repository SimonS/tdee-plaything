import getAllWeighins from "./getAllWeighins";
import nock from "nock";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

const buildGraphQLResponse = (nodes: unknown[], hasNextPage = false) => ({
  data: {
    weighins: {
      nodes,
      pageInfo: {
        endCursor: "123",
        startCursor: "321",
        hasNextPage,
        hasPreviousPage: false,
      },
    },
  },
});

test("getAllWeighins works with a single page", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(
      200,
      buildGraphQLResponse([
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
      ]),
    );

  const weighins = await getAllWeighins();

  expect(weighins).toHaveLength(3);
});
test("getAllWeighins returns aggregate of many pages", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(
      200,
      buildGraphQLResponse(
        [
          {
            bodyFatPercentage: 18,
            weighinTime: "2022-01-18T08:00:00+0000",
            weight: 80,
          },
        ],
        true,
      ),
    )
    .post("/graphql")
    .reply(
      200,
      buildGraphQLResponse([
        {
          bodyFatPercentage: 19,
          weighinTime: "2022-01-19T08:00:00+0000",
          weight: 81,
        },
      ]),
    );

  const weighins = await getAllWeighins();

  expect(weighins).toHaveLength(2);
});

test("getAllWeighins paginates by 100", async () => {
  let first = "";
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };

      first = query.match(/first: (\d*)/)?.[1] ?? "";

      return buildGraphQLResponse(
        [
          {
            bodyFatPercentage: 18,
            weighinTime: "2022-01-18T08:00:00+0000",
            weight: 80,
          },
        ],
        false,
      );
    });

  await getAllWeighins();

  expect(first).toEqual("100");
});

test("getAllWeighins returns every weigh-in as fetched, for the lifelog to order", async () => {
  const fetched = [
    {
      bodyFatPercentage: 20,
      weighinTime: "2022-01-17T08:00:00+0000",
      weight: 71,
      date: "2022-01-17T08:01:00",
      databaseId: 3,
    },
    {
      bodyFatPercentage: 18,
      weighinTime: "2022-01-14T08:00:00+0000",
      weight: 80,
      date: "2022-01-14T08:01:00",
      databaseId: 1,
    },
    {
      bodyFatPercentage: 22,
      weighinTime: "",
      weight: 79,
      date: "2020-02-01T09:00:00",
      databaseId: 2,
    },
  ];
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, buildGraphQLResponse(fetched));

  expect(await getAllWeighins()).toEqual(fetched);
});
