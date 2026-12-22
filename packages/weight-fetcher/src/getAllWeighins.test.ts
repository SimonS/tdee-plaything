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
          bodyFatPercentage: 18.37,
          weighinTime: "2022-01-18T07:38:00+0000",
          weight: 76.642,
        },
        {
          bodyFatPercentage: 19.71,
          weighinTime: "2022-01-17T07:40:00+0000",
          weight: 74.892,
        },
        {
          bodyFatPercentage: 19.82,
          weighinTime: "2022-01-15T08:33:00+0000",
          weight: 75.48,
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
            bodyFatPercentage: 18.37,
            weighinTime: "2022-01-18T07:38:00+0000",
            weight: 76.642,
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
          bodyFatPercentage: 19.37,
          weighinTime: "2022-01-19T07:38:00+0000",
          weight: 77.642,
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

      first = [...query.matchAll(/first: (\d*)/g)][0][1];

      return buildGraphQLResponse(
        [
          {
            bodyFatPercentage: 18.37,
            weighinTime: "2022-01-18T07:38:00+0000",
            weight: 76.642,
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
      bodyFatPercentage: 19.71,
      weighinTime: "2022-01-17T07:40:00+0000",
      weight: 74.892,
      date: "2022-01-17T07:41:00",
      databaseId: 3,
    },
    {
      bodyFatPercentage: 18.37,
      weighinTime: "2022-01-14T07:38:00+0000",
      weight: 76.642,
      date: "2022-01-14T07:39:00",
      databaseId: 1,
    },
    {
      bodyFatPercentage: 21.26,
      weighinTime: "",
      weight: 79.172,
      date: "2020-02-01T09:00:00",
      databaseId: 2,
    },
  ];
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, buildGraphQLResponse(fetched));

  expect(await getAllWeighins()).toEqual(fetched);
});
