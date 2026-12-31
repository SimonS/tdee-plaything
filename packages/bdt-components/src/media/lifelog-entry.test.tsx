import { render, screen } from "@testing-library/react";
import { LifeLogEntry } from "./lifelog-entry";
import type {
  Activity,
  Film,
  LifelogItem,
  Podcast,
  Weighin,
} from "@tdee/types/src/bdt";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const film: Film = {
  watchedDate: "2024-01-15",
  filmTitle: "Test Film",
  year: 2024,
  rating: 4,
  reviewLink: "https://letterboxd.com",
  content: "Great film",
  meta: { image: "", runtime: 120, original_language: "en" },
};

const podcast: Podcast = {
  listenDate: "2024-01-15T00:00:00",
  podcastTitle: "Test Episode",
  content: "Good episode",
  overcastURL: "https://overcast.fm",
  feedURL: "https://example.com/feed",
  episodeURL: "https://example.com/ep1",
  feedTitle: "Test Podcast",
  feedImage: "",
};

const weighin: Weighin = {
  weighinTime: "2024-01-15T07:00:00",
  weight: 80,
  bodyFatPercentage: 20,
};

const activity: Activity = {
  sourceId: "123",
  title: "Lunch Walk",
  activityType: "Walk",
  startDateLocalIso: "2024-01-15T12:10:00Z",
  distanceMeters: 5000,
  movingTimeSeconds: 3911,
};

const day = "2024-01-15";
const loggedFilm: LifelogItem = { day, kind: "film", entry: film };
const loggedPodcast: LifelogItem = { day, kind: "podcast", entry: podcast };
const loggedWeighin: LifelogItem = { day, kind: "weighin", entry: weighin };
const loggedActivity: LifelogItem = { day, kind: "activity", entry: activity };

const square = () =>
  screen.getByRole("paragraph").querySelector("[aria-hidden=true]");

describe("LifeLogEntry", () => {
  it("credits a film as watched, with the films square and no date", () => {
    render(<LifeLogEntry item={loggedFilm} />);

    expect(screen.getByRole("paragraph")).toHaveTextContent(/^Watched$/);
    expect(square()).toHaveStyle({ backgroundColor: colours.spotFilms });
  });

  it("links to a film's review when it has one", () => {
    render(<LifeLogEntry item={loggedFilm} />);

    expect(
      screen.getByRole("link", { name: "I wrote some thoughts on Letterboxd" }),
    ).toHaveAttribute("href", "https://letterboxd.com");
  });

  it("credits a podcast as listened to, with the podcasts square and no date", () => {
    render(<LifeLogEntry item={loggedPodcast} />);

    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Listened · Test Podcast$/,
    );
    expect(square()).toHaveStyle({ backgroundColor: colours.spotPodcasts });
  });

  it("credits a podcast without an episode URL as listened to", () => {
    render(
      <LifeLogEntry
        item={{ day, kind: "podcast", entry: { ...podcast, episodeURL: null } }}
      />,
    );

    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Listened · Test Podcast$/,
    );
  });

  it("credits a weigh-in as weighed, with the weigh-ins square and no date", () => {
    render(<LifeLogEntry item={loggedWeighin} />);

    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Weighed · 20% body fat$/,
    );
    expect(square()).toHaveStyle({ backgroundColor: colours.spotWeighIns });
  });

  it.each([
    ["Test Film 2024", loggedFilm],
    ["Test Episode", loggedPodcast],
    ["Weighed in at 80 kg", loggedWeighin],
    ["Lunch Walk, 3.11 mi", loggedActivity],
  ])("titles %s one level below its day's heading", (title, item) => {
    render(<LifeLogEntry item={item} />);

    expect(
      screen.getByRole("heading", { level: 3, name: title }),
    ).toBeInTheDocument();
  });

  it("shows a weigh-in's weight on a decorative tile in the weigh-ins spot", () => {
    render(<LifeLogEntry item={loggedWeighin} />);
    const tile = screen.getByText("80").parentElement;

    expect(tile).toHaveTextContent(/^80KG$/);
    expect(tile).toHaveAttribute("aria-hidden", "true");
    expect(tile).toHaveStyle({
      width: "112px",
      aspectRatio: "1",
      backgroundColor: colours.spotWeighIns,
    });
  });

  it("credits an activity with its type and time, with the activities square and no date", () => {
    render(<LifeLogEntry item={loggedActivity} />);

    expect(screen.getByRole("paragraph")).toHaveTextContent(/^Walk · 1h 5m$/);
    expect(square()).toHaveStyle({ backgroundColor: colours.spotActivities });
  });

  it("leaves out a distance and time an activity doesn't have", () => {
    render(
      <LifeLogEntry
        item={{
          day,
          kind: "activity",
          entry: {
            ...activity,
            activityType: "WeightTraining",
            distanceMeters: 0,
            movingTimeSeconds: undefined,
          },
        }}
      />,
    );

    expect(screen.getByRole("heading")).toHaveTextContent(/^Lunch Walk$/);
    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Weight Training$/,
    );
  });

  it("links an activity to Strava", () => {
    render(<LifeLogEntry item={loggedActivity} />);

    expect(
      screen.getByRole("link", { name: "View on Strava" }),
    ).toHaveAttribute("href", "https://www.strava.com/activities/123");
  });

  it.each([
    ["route", "_p~iF~ps|U_ulLnnqC_mqNvxq`@"],
    ["icon", undefined],
  ])(
    "shows an activity's %s on a decorative 112px square",
    (_, mapSummaryPolyline) => {
      const { container } = render(
        <LifeLogEntry
          item={{
            day,
            kind: "activity",
            entry: { ...activity, mapSummaryPolyline },
          }}
        />,
      );
      const sketch = container.querySelector("svg")!;

      expect(sketch).toHaveAttribute("aria-hidden", "true");
      expect(sketch.parentElement).toHaveStyle({
        width: "112px",
        aspectRatio: "1",
        backgroundColor: colours.spotActivities,
      });
    },
  );
});
