import type { LifelogItem } from "@tdee/types/src/bdt";
import { latestOfEach } from "./latest";

const film = (day: string): LifelogItem => ({
  day,
  kind: "film",
  entry: {
    watchedDate: day,
    filmTitle: "A film",
    year: 2015,
    rating: 4,
    reviewLink: "https://example.com/review",
    content: "",
    meta: { image: null, runtime: 95, original_language: "en" },
  },
});

const podcast = (day: string): LifelogItem => ({
  day,
  kind: "podcast",
  entry: {
    listenDate: `${day}T20:35:16.000Z`,
    podcastTitle: "An episode",
    content: "",
    overcastURL: null,
    feedURL: null,
    episodeURL: null,
    feedTitle: "A feed",
    feedImage: "",
  },
});

const weighin = (day: string): LifelogItem => ({
  day,
  kind: "weighin",
  entry: {
    weighinTime: `${day}T08:00:00+0000`,
    weight: 70,
    bodyFatPercentage: 20,
  },
});

const activity = (day: string): LifelogItem => ({
  day,
  kind: "activity",
  entry: {
    title: "A walk",
    activityType: "Walk",
    startDateLocalIso: `${day}T12:10:00Z`,
  },
});

describe("latestOfEach", () => {
  it("keeps the first of each kind, in the LifeLog's order", () => {
    expect(
      latestOfEach([
        podcast("2022-03-09"),
        podcast("2022-03-08"),
        weighin("2022-03-07"),
        film("2022-03-06"),
        weighin("2022-03-05"),
        film("2022-03-04"),
        activity("2022-03-03"),
        activity("2022-03-02"),
      ]),
    ).toEqual([
      podcast("2022-03-09"),
      weighin("2022-03-07"),
      film("2022-03-06"),
      activity("2022-03-03"),
    ]);
  });

  it("leaves out a kind that has never been logged", () => {
    expect(latestOfEach([film("2022-03-06")])).toEqual([film("2022-03-06")]);
  });
});
