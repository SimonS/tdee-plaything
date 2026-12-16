import getFilms from "./getFilms";
import nock from "nock";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

afterEach(() => nock.cleanAll());

test("with no additional parameters, returns most recent films and basic meta object", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql")
    .reply(200, {
      data: {
        films: {
          nodes: [
            {
              watchedDate: "2020-01-01",
              filmTitle: "Don't Tell Mom The Babysitter's Dead",
              year: "2020",
              rating: "4",
              meta: {
                image: "img/dont-tell-mom-the-babysitters-dead.jpg",
                runtime: "1h 30m",
                original_language: "en",
              },
            },
            {
              watchedDate: "2020-01-01",
              filmTitle: "Don't Tell Mom The Babysitter's Dead",
              year: "2020",
              rating: "4",
              meta: {
                image: "img/dont-tell-mom-the-babysitters-dead.jpg",
                runtime: "1h 30m",
                original_language: "en",
              },
            },
            {
              watchedDate: "2020-01-01",
              filmTitle: "Don't Tell Mom The Babysitter's Dead",
              year: "2020",
              rating: "4",
              meta: {
                image: "img/dont-tell-mom-the-babysitters-dead.jpg",
                runtime: "1h 30m",
                original_language: "en",
              },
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
  const { films, meta } = await getFilms();

  expect(films).toHaveLength(3);
  expect(meta.hasNextPage).toBeTruthy();
});

test("accepts 'after' as a parameter and sends it to graphql", async () => {
  const after = "123";

  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql", (body) => {
      return body.query.indexOf(after) !== -1;
    })
    .reply(200, {
      data: {
        films: {
          nodes: [],
          pageInfo: {
            endCursor: "123",
            startCursor: "321",
            hasNextPage: true,
            hasPreviousPage: true,
          },
        },
      },
    });

  const { meta } = await getFilms(after);

  expect(meta.hasPreviousPage).toBeTruthy();
});

test("asks for each film's post date and database ID, which order the lifelog", async () => {
  nock("https://breakfastdinnertea.co.uk")
    .post(
      "/graphql",
      (body) =>
        /(^|\s)date(\s|$)/m.test(body.query) &&
        /(^|\s)databaseId(\s|$)/m.test(body.query),
    )
    .reply(200, {
      data: {
        films: {
          nodes: [],
          pageInfo: {
            endCursor: "123",
            startCursor: "321",
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
      },
    });

  await getFilms();

  expect(nock.isDone()).toBe(true);
});
