import lifelogOf from "./lifelog";

const weighin = {
  weighinTime: "2022-03-09T08:01:00+0000",
  weight: 75.3,
  bodyFatPercentage: 19.67,
};

const film = {
  watchedDate: "2022-03-06",
  filmTitle: "Hello, My Name Is Doris",
  year: 2015,
  rating: 4,
  reviewLink: "https://letterboxd.com/simonscarfe/film/hello-my-name-is-doris/",
  content: "",
  meta: { image: "doris.jpg", runtime: 95, original_language: "en" },
};

const podcast = {
  listenDate: "2022-03-08T20:35:16.000Z",
  podcastTitle: "An episode",
  content: "",
  overcastURL: "https://overcast.fm/+abc",
  feedURL: "https://example.com/feed",
  episodeURL: "https://example.com/episode",
  feedTitle: "A feed",
  feedImage: "feed.jpg",
};

test("lists every type together, most recently posted first", () => {
  const lifelog = lifelogOf(
    [{ ...weighin, date: "2022-03-09T08:05:00", databaseId: 3 }],
    [{ ...film, date: "2022-03-10T09:00:00", databaseId: 1 }],
    [{ ...podcast, date: "2022-03-08T21:00:00", databaseId: 2 }],
  );

  expect(lifelog).toEqual([film, weighin, podcast]);
});

test("lists entries posted in the same second by database ID, highest first", () => {
  const sameSecond = "2022-03-09T03:04:15";
  const older = { ...podcast, podcastTitle: "Older" };
  const newer = { ...podcast, podcastTitle: "Newer" };

  const lifelog = lifelogOf(
    [{ ...weighin, date: sameSecond, databaseId: 41 }],
    [],
    [
      { ...older, date: sameSecond, databaseId: 40 },
      { ...newer, date: sameSecond, databaseId: 42 },
    ],
  );

  expect(lifelog).toEqual([newer, weighin, older]);
});
