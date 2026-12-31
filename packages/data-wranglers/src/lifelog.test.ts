import type { LifelogItem, PostDate } from "@tdee/types/src/bdt";
import lifelogOf, { byDay } from "./lifelog";

const weighin = {
  weighinTime: "2022-03-09T08:00:00+0000",
  weight: 70,
  bodyFatPercentage: 20,
};

const film = {
  watchedDate: "2022-03-09",
  filmTitle: "Hello, My Name Is Doris",
  year: 2015,
  rating: 4,
  reviewLink: "https://letterboxd.com/simonscarfe/film/hello-my-name-is-doris/",
  content: "",
  meta: { image: "doris.jpg", runtime: 95, original_language: "en" },
};

const podcast = {
  listenDate: "2022-03-09T20:35:16.000Z",
  podcastTitle: "An episode",
  content: "",
  overcastURL: "https://overcast.fm/+abc",
  feedURL: "https://example.com/feed",
  episodeURL: "https://example.com/episode",
  feedTitle: "A feed",
  feedImage: "feed.jpg",
};

const activity = {
  title: "Evening Run",
  activityType: "Run",
  startDateLocalIso: "2022-03-09T18:10:00Z",
};

const posted = (date: PostDate, databaseId = 1) => ({ date, databaseId });
const anyPost = posted("2022-03-20T09:00:00");

describe("lifelogOf", () => {
  it("lists the newest day first, however late an entry was posted", () => {
    const earlier = { ...film, watchedDate: "2022-03-06" };

    const lifelog = lifelogOf(
      [{ ...weighin, ...posted("2022-03-09T08:05:00") }],
      [{ ...earlier, ...posted("2022-03-12T09:00:00") }],
      [],
      [],
    );

    expect(lifelog).toEqual([
      { day: "2022-03-09", kind: "weighin", entry: weighin },
      { day: "2022-03-06", kind: "film", entry: earlier },
    ]);
  });

  it("lists a day's entries newest first, with its films, which have no time, at the top", () => {
    const early = { ...podcast, listenDate: "2022-03-09T07:30:00.000Z" };

    const lifelog = lifelogOf(
      [{ ...weighin, ...anyPost }],
      [{ ...film, ...anyPost }],
      [
        { ...early, ...anyPost },
        { ...podcast, ...anyPost },
      ],
      [{ ...activity, ...anyPost }],
    );

    expect(lifelog.map(({ entry }) => entry)).toEqual([
      film,
      podcast,
      activity,
      weighin,
      early,
    ]);
  });

  it("lists a day's films by when they were posted, newest first", () => {
    const first = { ...film, filmTitle: "First" };
    const second = { ...film, filmTitle: "Second" };
    const third = { ...film, filmTitle: "Third" };

    const lifelog = lifelogOf(
      [],
      [
        { ...second, ...posted("2022-03-10T09:00:00", 7) },
        { ...first, ...posted("2022-03-09T23:00:00", 9) },
        { ...third, ...posted("2022-03-10T09:00:00", 8) },
      ],
      [],
      [],
    );

    expect(lifelog.map(({ entry }) => entry)).toEqual([third, second, first]);
  });

  it.each([
    ["2022-01-10T23:59:59.000Z", "2022-01-10"],
    ["2022-01-11T00:00:00.000Z", "2022-01-11"],
    ["2022-07-10T22:59:59.000Z", "2022-07-10"],
    ["2022-07-10T23:00:00.000Z", "2022-07-11"],
  ])(
    "puts a podcast heard at %s on %s, the day in London",
    (listenDate, day) => {
      const [item] = lifelogOf(
        [],
        [],
        [{ ...podcast, listenDate, ...anyPost }],
        [],
      );

      expect(item?.day).toBe(day);
    },
  );

  it("reads a weigh-in's time as London's clock, whatever its offset says", () => {
    const summerNight = { ...weighin, weighinTime: "2022-07-10T23:30:00+0000" };
    const before = { ...podcast, listenDate: "2022-07-10T22:15:00.000Z" };
    const after = { ...podcast, listenDate: "2022-07-10T22:45:00.000Z" };

    const lifelog = lifelogOf(
      [{ ...summerNight, ...anyPost }],
      [],
      [
        { ...before, ...anyPost },
        { ...after, ...anyPost },
      ],
      [],
    );

    expect(lifelog).toEqual([
      { day: "2022-07-10", kind: "podcast", entry: after },
      { day: "2022-07-10", kind: "weighin", entry: summerNight },
      { day: "2022-07-10", kind: "podcast", entry: before },
    ]);
  });

  it("reads an activity's start as the clock time it's written in, whatever its offset says", () => {
    const summerNight = {
      ...activity,
      startDateLocalIso: "2022-07-10T23:30:00Z",
    };
    const before = { ...podcast, listenDate: "2022-07-10T22:15:00.000Z" };
    const after = { ...podcast, listenDate: "2022-07-10T22:45:00.000Z" };

    const lifelog = lifelogOf(
      [],
      [],
      [
        { ...before, ...anyPost },
        { ...after, ...anyPost },
      ],
      [{ ...summerNight, ...anyPost }],
    );

    expect(lifelog).toEqual([
      { day: "2022-07-10", kind: "podcast", entry: after },
      { day: "2022-07-10", kind: "activity", entry: summerNight },
      { day: "2022-07-10", kind: "podcast", entry: before },
    ]);
  });

  it("lists an activity and a podcast at the same moment by when they were posted", () => {
    const same = { ...podcast, listenDate: "2022-03-09T18:10:00.000Z" };

    const lifelog = lifelogOf(
      [],
      [],
      [{ ...same, ...posted("2022-03-09T21:00:00") }],
      [{ ...activity, ...posted("2022-03-09T19:00:00") }],
    );

    expect(lifelog.map(({ entry }) => entry)).toEqual([same, activity]);
  });

  it("puts a weigh-in without a time at the time it was posted", () => {
    const timeless = { ...weighin, weighinTime: "" };

    const lifelog = lifelogOf(
      [
        { ...timeless, ...posted("2022-03-09T08:10:34") },
        { ...weighin, ...posted("2022-03-09T08:05:00") },
      ],
      [],
      [],
      [],
    );

    expect(lifelog).toEqual([
      { day: "2022-03-09", kind: "weighin", entry: timeless },
      { day: "2022-03-09", kind: "weighin", entry: weighin },
    ]);
  });
});

describe("byDay", () => {
  const filmOn = (day: string): LifelogItem => ({
    day,
    kind: "film",
    entry: { ...film, watchedDate: day },
  });
  const items: LifelogItem[] = [
    filmOn("2022-03-09"),
    { day: "2022-03-09", kind: "podcast", entry: podcast },
    { day: "2022-03-09", kind: "weighin", entry: weighin },
    { day: "2022-03-09", kind: "activity", entry: activity },
  ];

  it("groups neighbouring items of every kind under their day, in the order given", () => {
    expect(byDay([filmOn("2022-03-10"), ...items])).toEqual([
      { day: "2022-03-10", entries: [filmOn("2022-03-10")] },
      { day: "2022-03-09", entries: items },
    ]);
  });

  it("repeats a day that a page break splits, on both pages", () => {
    expect([byDay(items.slice(0, 1)), byDay(items.slice(1))]).toEqual([
      [{ day: "2022-03-09", entries: items.slice(0, 1) }],
      [{ day: "2022-03-09", entries: items.slice(1) }],
    ]);
  });

  it("gives no days for no items", () => {
    expect(byDay([])).toEqual([]);
  });
});
