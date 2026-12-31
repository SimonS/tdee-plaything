import getAllFilms from "./getAllFilms";
import nock from "nock";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

const generateFilmCollection = (num: number, reverse = false) =>
  Array(num)
    .fill("")
    .map((_, i) => ({
      watchedDate: `2020-01-0${reverse ? num - i : i + 1}`,
      filmTitle: `Film #${i}`,
      year: 2020,
      rating: 4,
      meta: {
        image: "img/dont-tell-mom-the-babysitters-dead.jpg",
        runtime: 90,
        original_language: "en",
      },
      reviewLink: "",
      content: "",
    }));

const buildFilmsResponse = (
  num: number,
  hasNextPage = false,
  reverse = false,
) => ({
  data: {
    films: {
      nodes: generateFilmCollection(num, reverse),
      pageInfo: {
        endCursor: "123",
        startCursor: "321",
        hasNextPage,
        hasPreviousPage: false,
      },
    },
  },
});

test("getAllFilms works with a single page", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, buildFilmsResponse(3));

  const films = await getAllFilms();

  expect(films).toHaveLength(3);
});

test("getAllFilms returns aggregate of many pages", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .persist() // persist interceptor to catch infinite loops
    .post("/graphql")
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const after = query.match(/after: "(\w*)"/)?.[1] ?? "";

      if (after === "") return buildFilmsResponse(1, true);

      return buildFilmsResponse(1);
    });

  const films = await getAllFilms();

  expect(films).toHaveLength(2);
});

test("getAllFilms forces pagination of 100", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .persist() // persist interceptor to catch infinite loops
    .post("/graphql")
    .reply(200, async function (request: Request) {
      const { query } = (await request.json()) as { query: string };
      const after = query.match(/after: "(\w*)"/)?.[1] ?? "";
      const first = query.match(/first: (\d*)/)?.[1] ?? "";

      if (after === "") return buildFilmsResponse(parseInt(first, 10), true);

      return buildFilmsResponse(parseInt(first, 10));
    });

  const films = await getAllFilms();

  expect(films).toHaveLength(200);
});
