import { render, screen, within } from "@testing-library/react";
import type { LifelogItem, Weighin } from "@tdee/types/src/bdt";
import { renderOnPhone } from "../test-support/phone";
import { colours } from "../tokens/tokens";
import { LatestLogs } from "./latest-logs";
import "../tokens/tokens.css";

const filmEntry = {
  watchedDate: "2024-01-15",
  filmTitle: "Test Film",
  year: 1999,
  rating: 4,
  reviewLink: "https://example.com/review",
  content: "",
  meta: {
    image: "https://image.tmdb.org/t/p/w154/poster.jpg",
    runtime: 120,
    original_language: "en",
  },
};

const podcastEntry = {
  listenDate: "2024-01-14T20:00:00.000Z",
  podcastTitle: "Test Episode",
  content: "",
  overcastURL: null,
  feedURL: null,
  episodeURL: "https://example.com/episode",
  feedTitle: "Test Podcast",
  feedImage: "/artwork/test-320.avif",
  feedImageSrcSet: "/artwork/test-320.avif 320w, /artwork/test-640.avif 640w",
};

const activityEntry = {
  title: "Test Walk",
  activityType: "TrailWalk",
  startDateLocalIso: "2024-01-13T12:10:00Z",
  distanceMeters: 5000,
  movingTimeSeconds: 3911,
};

const weighin: Weighin = {
  weighinTime: "2024-01-12T07:00:00+0000",
  weight: 70,
  bodyFatPercentage: 20,
};

const film = {
  day: "2024-01-15",
  kind: "film",
  entry: filmEntry,
} satisfies LifelogItem;
const podcast = {
  day: "2024-01-14",
  kind: "podcast",
  entry: podcastEntry,
} satisfies LifelogItem;
const activity = {
  day: "2024-01-13",
  kind: "activity",
  entry: activityEntry,
} satisfies LifelogItem;
const weight = {
  day: "2024-01-12",
  kind: "weighin",
  entry: weighin,
} satisfies LifelogItem;

const everyKind = [film, podcast, activity, weight];

const logs = (latest: LifelogItem[]) => (
  <LatestLogs
    latest={latest}
    weighins={[{ ...weighin, weight: 72 }, weighin]}
  />
);

const linkFor = (
  title: RegExp,
  page: Pick<typeof screen, "getByRole"> = screen,
) => page.getByRole("link", { name: title });

const leadingWith = (lead: LifelogItem) => [
  lead,
  ...everyKind.filter((item) => item !== lead),
];

describe("LatestLogs", () => {
  it("links each log to its section, in the order given", () => {
    render(logs(everyKind));

    expect(
      screen
        .getAllByRole("link")
        .map((link) => [
          within(link).getByRole("heading", { level: 2 }).textContent,
          link.getAttribute("href"),
        ]),
    ).toEqual([
      ["Test Film 1999", "/films/"],
      ["Test Episode", "/podcasts/"],
      ["Test Walk", "/activities/"],
      ["70.0 kg", "/weight/"],
    ]);
  });

  it.each([
    [/Test Film/, ["Watched · Mon 15 Jan 2024"]],
    [/Test Episode/, ["Listened · Sun 14 Jan 2024", "Test Podcast"]],
    [/Test Walk/, ["Trail Walk · Sat 13 Jan 2024", "3.11 mi · 1h 5m"]],
    [/70.0 kg/, ["Weighed · Fri 12 Jan 2024"]],
  ])("credits %s with what was logged and when", (title, lines) => {
    render(logs(everyKind));

    expect(
      within(linkFor(title))
        .getAllByRole("paragraph")
        .map((line) => line.textContent),
    ).toEqual(lines);
  });

  it("sets a title of 25 characters or more smaller when it leads", () => {
    const sizeOf = (podcastTitle: string) => {
      const { unmount } = render(
        logs([{ ...podcast, entry: { ...podcastEntry, podcastTitle } }]),
      );
      const { fontSize } = getComputedStyle(screen.getByRole("heading"));
      unmount();
      return parseFloat(fontSize);
    };

    expect(sizeOf("x".repeat(24))).toBe(sizeOf("x"));
    expect(sizeOf("x".repeat(25))).toBeLessThan(sizeOf("x"));
    expect(sizeOf("x".repeat(25))).toBe(sizeOf("x".repeat(90)));
  });

  it("sets titles in capitals, but not a weight's unit or an episode below the lead", () => {
    render(logs(everyKind));
    const caseOf = (title: RegExp) =>
      getComputedStyle(within(linkFor(title)).getByRole("heading"))
        .textTransform;

    expect(caseOf(/Test Film/)).toBe("uppercase");
    expect(caseOf(/Test Walk/)).toBe("uppercase");
    expect(caseOf(/Test Episode/)).toBe("none");
    expect(getComputedStyle(screen.getByText("kg")).textTransform).toBe("none");
  });

  it("sets the lead's title larger than the others", () => {
    render(logs(leadingWith(activity)));
    const [lead, ...others] = screen
      .getAllByRole("heading")
      .map((title) => parseFloat(getComputedStyle(title).fontSize));

    expect(lead).toBeGreaterThan(Math.max(...others));
  });

  it("gives the weight line more room when it leads", () => {
    const roomWhenLedBy = (lead: LifelogItem) => {
      const { unmount } = render(logs(leadingWith(lead)));
      const sketch = linkFor(/70.0 kg/).querySelector("svg")!;
      const padding = parseFloat(getComputedStyle(sketch).paddingLeft);
      unmount();
      return padding;
    };

    expect(roomWhenLedBy(film)).toBeGreaterThan(0);
    expect(roomWhenLedBy(weight)).toBeGreaterThan(roomWhenLedBy(film));
  });

  it("sets an episode in capitals when it leads", () => {
    render(logs([podcast]));

    expect(screen.getByRole("heading")).toHaveStyle({
      textTransform: "uppercase",
    });
  });

  it("keeps a weight's unit as written when it leads", () => {
    render(logs([weight]));

    expect(screen.getByText("kg")).toHaveStyle({ textTransform: "none" });
  });

  it("shows nothing when nothing has been logged", () => {
    const { container } = render(logs([]));

    expect(container).toBeEmptyDOMElement();
  });

  it("dates a log by its day in the LifeLog", () => {
    render(
      logs([
        {
          day: "2024-07-11",
          kind: "podcast",
          entry: { ...podcastEntry, listenDate: "2024-07-10T23:30:00.000Z" },
        },
      ]),
    );

    expect(screen.getByText("Thu 11 Jul 2024")).toBeInTheDocument();
  });

  it("leaves out figures an activity doesn't have", () => {
    render(
      logs([
        {
          ...activity,
          entry: {
            ...activityEntry,
            distanceMeters: 0,
            movingTimeSeconds: undefined,
          },
        },
      ]),
    );

    expect(screen.getAllByRole("paragraph")).toHaveLength(1);
  });

  it.each([
    [/Test Film/, colours.spotFilms, colours.spotFilmsOn],
    [/Test Episode/, colours.spotPodcasts, colours.spotPodcastsOn],
    [/Test Walk/, colours.spotActivities, colours.spotActivitiesOn],
    [/70.0 kg/, colours.spotWeighIns, colours.spotWeighInsOn],
  ])(
    "sets %s on its section's spot, in that spot's text colour",
    (title, spot, on) => {
      render(logs(everyKind));

      expect(linkFor(title)).toHaveStyle({ backgroundColor: spot });
      expect(within(linkFor(title)).getByRole("heading")).toHaveStyle({
        color: on,
      });
    },
  );

  it("shows TMDB's 500px poster, tinted into the films spot", () => {
    render(logs([film]));
    const poster = linkFor(/Test Film/).querySelector("img");

    expect(poster).toHaveAttribute(
      "src",
      "https://image.tmdb.org/t/p/w500/poster.jpg",
    );
    expect(poster).toHaveStyle({ filter: "url(#tint-films)" });
  });

  it("shows the podcast's artwork, tinted into the podcasts spot", () => {
    render(logs([podcast]));
    const artwork = linkFor(/Test Episode/).querySelector("img");

    expect(artwork).toHaveAttribute("src", "/artwork/test-320.avif");
    expect(artwork).toHaveAttribute("srcset", podcastEntry.feedImageSrcSet);
    expect(artwork).toHaveStyle({ filter: "url(#tint-podcasts)" });
  });

  it("leaves naming a picture to the log's own title", () => {
    render(logs([film, podcast]));

    expect(screen.queryByRole("img")).toBeNull();
  });

  it("says when a film has no poster or a podcast no artwork", () => {
    render(
      logs([
        {
          ...film,
          entry: { ...filmEntry, meta: { ...filmEntry.meta, image: null } },
        },
        { ...podcast, entry: { ...podcastEntry, feedImage: "" } },
      ]),
    );

    expect(
      screen.getAllByRole("img").map((img) => img.getAttribute("aria-label")),
    ).toEqual(["No poster for 'Test Film'", "No artwork for Test Podcast"]);
  });

  it("names a podcast without artwork by its episode when its feed has no title", () => {
    render(
      logs([
        {
          ...podcast,
          entry: { ...podcastEntry, feedImage: "", feedTitle: "" },
        },
      ]),
    );

    expect(
      screen.getByRole("img", { name: "No artwork for Test Episode" }),
    ).toBeInTheDocument();
  });

  it("draws an activity and the recent weights as decoration", () => {
    render(logs([activity, weight]));

    expect(linkFor(/Test Walk/).querySelector("svg path")).not.toBeNull();
    expect(
      linkFor(/70.0 kg/).querySelector("svg[aria-hidden=true] polyline"),
    ).toHaveAttribute("points", "8,20 292,110");
  });

  it.each([
    ["a film", film],
    ["a podcast", podcast],
    ["an activity", activity],
    ["a weigh-in", weight],
  ])(
    "sets the picture beside the text only in the first log, when it's %s",
    (_, lead) => {
      render(logs(leadingWith(lead)));

      expect(
        screen
          .getAllByRole("link")
          .map((link) => getComputedStyle(link).flexDirection),
      ).toEqual(["row", "column", "column", "column"]);
    },
  );

  it.each([
    [/Test Film/, "0.667"],
    [/Test Episode/, "1"],
    [/Test Walk/, "1.1"],
    [/70.0 kg/, "1.1"],
  ])("gives %s a picture of its kind's shape", (title, aspectRatio) => {
    render(logs(everyKind));

    expect(linkFor(title).firstElementChild).toHaveStyle({ aspectRatio });
  });

  it("fills a block with the drawing that stands in for a missing picture", () => {
    render(
      logs([
        {
          ...film,
          entry: { ...filmEntry, meta: { ...filmEntry.meta, image: null } },
        },
      ]),
    );

    expect(screen.getByRole("img")).toHaveStyle({
      height: "100%",
      width: "100%",
    });
  });

  it.each([
    ["a film", film, /70.0 kg/],
    ["a podcast", podcast, /70.0 kg/],
    ["an activity", activity, /70.0 kg/],
    ["a weigh-in", weight, /Test Walk/],
  ])(
    "on a phone, stacks the lead over two logs side by side and a full-width one when %s leads",
    (_, lead, last) => {
      const page = renderOnPhone(logs(leadingWith(lead)));
      const [first, ...others] = page.getAllByRole("link");
      const widths = others.map((link) => getComputedStyle(link).flexBasis);

      expect(first).toHaveStyle({ flexDirection: "column" });
      expect(widths.filter((width) => width === "50%")).toHaveLength(2);
      expect(linkFor(last, page)).toHaveStyle({
        flexBasis: "100%",
        order: "1",
      });
    },
  );

  it("on a phone, makes the full-width picture below the lead shallower and keeps the others' shapes", () => {
    const page = renderOnPhone(logs(everyKind));
    const shapeOf = (title: RegExp) =>
      getComputedStyle(linkFor(title, page).firstElementChild!).aspectRatio;

    expect(shapeOf(/Test Film/)).toBe("0.667 / 1");
    expect(shapeOf(/Test Episode/)).toBe("1 / 1");
    expect(shapeOf(/Test Walk/)).toBe("1.1 / 1");
    expect(shapeOf(/70.0 kg/)).toBe("2 / 1");
  });

  it("on a phone, sets the titles below the lead smaller", () => {
    const sizes = (page: Pick<typeof screen, "getAllByRole">) =>
      page
        .getAllByRole("heading")
        .slice(1)
        .map((title) => parseFloat(getComputedStyle(title).fontSize));
    const { unmount } = render(logs(leadingWith(film)));
    const wide = sizes(screen);
    unmount();

    sizes(renderOnPhone(logs(leadingWith(film)))).forEach((size, i) =>
      expect(size).toBeLessThan(wide[i]!),
    );
  });
});
