import { loginToOvercast, getOvercastListens } from "./getOvercastListens";
import nock from "nock";
import { readFileSync } from "fs";
import * as path from "path";

beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());
afterEach(() => nock.cleanAll());

const rootUrl = "https://overcast.fm/";

const setupLogin = async () => {
  nock(rootUrl)
    .post("/login", "then=podcasts&email=email%40email.com&password=password")
    .reply(302, undefined, { location: "podcasts" })
    .get("/podcasts")
    .reply(200);

  return await loginToOvercast("email@email.com", "password");
};

const setupOPML = (fixture: string) => {
  const latestOPML = readFileSync(
    path.join(import.meta.dirname, `../__FIXTURES__/${fixture}.xml`),
  );

  nock(rootUrl).get("/account/export_opml/extended").reply(200, latestOPML);
};

test("successfully logs into overcast", async () => {
  const loginSuccessful = await setupLogin();

  expect(loginSuccessful).toBe(true);
});

test("reports a failed login when Overcast doesn't send it on to the podcasts page", async () => {
  nock(rootUrl)
    .post("/login", "then=podcasts&email=email%40email.com&password=wrong")
    .reply(200, "<html><body>Incorrect password</body></html>");

  const loginSuccessful = await loginToOvercast("email@email.com", "wrong");

  expect(loginSuccessful).toBe(false);
});

test("sends the session cookie the login set when it asks for listens", async () => {
  nock(rootUrl)
    .post("/login")
    .reply(302, undefined, {
      location: "podcasts",
      "set-cookie": "o=session-from-login; Path=/; Secure; HttpOnly",
    })
    .get("/podcasts")
    .reply(200);
  await loginToOvercast("email@email.com", "password");
  nock(rootUrl)
    .get("/account/export_opml/extended")
    .matchHeader("cookie", /(^|; )o=session-from-login(;|$)/)
    .reply(
      200,
      readFileSync(
        path.join(import.meta.dirname, "../__FIXTURES__/no-listens.xml"),
      ),
    );

  const result = await getOvercastListens();

  expect(result).toEqual({ listens: [], incomplete: [] });
});

test("returns no listens when there are no new ones", async () => {
  await setupLogin();
  setupOPML("no-listens");

  const result = await getOvercastListens();

  expect(result).toEqual({ listens: [], incomplete: [] });
});

test("takes a since parameter and returns only results since after then", async () => {
  await setupLogin();
  setupOPML("listens");

  const { listens, incomplete } = await getOvercastListens(
    new Date("2021-12-10T00:00:00"),
  );

  expect(incomplete).toEqual([]);
  expect(listens).toEqual([
    {
      pubDate: new Date("2021-05-19T08:00:00-04:00"),
      title:
        "ML173: Dean Nelson on Interviewing Like a Pro, Confronting Career Crisis and Talking to Your Heroes",
      url: "https://metalearn.libsyn.com/ml174-dean-nelson-on-interviewing-like-a-pro-confronting-career-crisis",
      overcastUrl: "https://overcast.fm/+GdL6nZx1Y",
      sourceUrl:
        "https://traffic.libsyn.com/secure/metalearn/ML173__Dean_Nelson_on_Interviewing_Like_a_Pro_Confronting_Career_Crisis_and_Talking_to_Your_Heroes.mp3?dest-id=351957",
      userUpdatedDate: new Date("2021-12-10T17:33:09-05:00"),
      feedUrl: "https://metalearn.libsyn.com/rss",
    },
  ]);
});

test("returns an array of listened tracks", async () => {
  await setupLogin();
  setupOPML("listens");

  const { listens, incomplete } = await getOvercastListens();

  expect(incomplete).toEqual([]);
  expect(listens).toEqual([
    {
      pubDate: new Date("2021-02-18T07:00:00-05:00"),
      title: "Ep. 72: Habit Tune-Up: Excessive Planning Syndrome",
      url: "",
      overcastUrl: "https://overcast.fm/+b1V0WLux0",
      sourceUrl:
        "https://www.buzzsprout.com/1121972/7901239-ep-72-habit-tune-up-excessive-planning-syndrome.mp3",
      userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
      feedUrl: "https://feeds.buzzsprout.com/1121972.rss",
    },
    {
      pubDate: new Date("2021-05-19T08:00:00-04:00"),
      title:
        "ML173: Dean Nelson on Interviewing Like a Pro, Confronting Career Crisis and Talking to Your Heroes",
      url: "https://metalearn.libsyn.com/ml174-dean-nelson-on-interviewing-like-a-pro-confronting-career-crisis",
      overcastUrl: "https://overcast.fm/+GdL6nZx1Y",
      sourceUrl:
        "https://traffic.libsyn.com/secure/metalearn/ML173__Dean_Nelson_on_Interviewing_Like_a_Pro_Confronting_Career_Crisis_and_Talking_to_Your_Heroes.mp3?dest-id=351957",
      userUpdatedDate: new Date("2021-12-10T17:33:09-05:00"),
      feedUrl: "https://metalearn.libsyn.com/rss",
    },
  ]);
});

test("reports played episodes missing an attribute a listen needs", async () => {
  await setupLogin();
  setupOPML("incomplete-listens");

  const { listens, incomplete } = await getOvercastListens();

  expect(listens).toEqual([
    {
      pubDate: new Date("2021-02-18T07:00:00-05:00"),
      title: "Ep. 1: Complete",
      url: "https://example.com/1",
      overcastUrl: "https://overcast.fm/+ep1",
      sourceUrl: "https://example.com/1.mp3",
      userUpdatedDate: new Date("2021-09-05T09:51:05-04:00"),
      feedUrl: "https://example.com/feed.rss",
    },
  ]);
  expect(incomplete).toEqual([
    { episode: "https://overcast.fm/+ep2", missing: ["title"] },
    { episode: "Ep. 3: No publish date", missing: ["pubDate"] },
    { episode: "104", missing: ["title", "overcastUrl"] },
    { episode: "Ep. 5: No listen date", missing: ["userUpdatedDate"] },
    { episode: "unidentified", missing: ["title", "overcastUrl"] },
    { episode: "Ep. 7: No Overcast URL", missing: ["overcastUrl"] },
    { episode: "Ep. 8: No enclosure URL", missing: ["enclosureUrl"] },
  ]);
});

test("reports an episode with no listen date whatever the since date", async () => {
  await setupLogin();
  setupOPML("incomplete-listens");

  const { listens, incomplete } = await getOvercastListens(
    new Date("2022-01-01T00:00:00"),
  );

  expect(listens).toEqual([]);
  expect(incomplete).toEqual([
    { episode: "Ep. 5: No listen date", missing: ["userUpdatedDate"] },
  ]);
});

test("leaves out a listen made at the since date", async () => {
  await setupLogin();
  setupOPML("listens");

  const { listens } = await getOvercastListens(
    new Date("2021-12-10T17:33:09-05:00"),
  );

  expect(listens).toEqual([]);
});

test("keeps empty attributes as empty strings", async () => {
  await setupLogin();
  setupOPML("edge-listens");

  const { listens, incomplete } = await getOvercastListens();

  expect(incomplete).toEqual([]);
  expect(listens).toMatchObject([
    { title: "", overcastUrl: "", sourceUrl: "" },
  ]);
});

test("gives a listen from a feed with no URL an empty feed URL", async () => {
  await setupLogin();
  setupOPML("edge-listens");

  const { listens } = await getOvercastListens();

  expect(listens).toMatchObject([{ feedUrl: "" }]);
});
