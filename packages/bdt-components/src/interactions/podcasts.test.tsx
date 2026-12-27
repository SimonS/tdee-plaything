import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { renderOnPhone } from "../test-support/phone";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { podcasts } from "../stores/podcasts";
import { stepFor } from "../visualisations/heatmap-year";
import PodcastList from "../media/podcasts";
import PodcastCalendar, { daySteps, weekSteps } from "./podcasts";

const fetchMock = stubFetch();

beforeEach(() => {
  podcasts.set({ status: "idle", entries: [] });
  fetchMock.mockReturnValue(
    respondWith(200, [{ podcastTitle: "Podcast #1", episodeURL: "" }]),
  );
});

const aggregated = [
  { day: "2024-05-01", value: 1 },
  { day: "2025-03-10", value: 23 },
  { day: "2025-03-12", value: 4 },
  { day: "2026-01-02", value: 6 },
];

const calendar = <PodcastCalendar aggregated={aggregated} currentYear={2026} />;

const renderWithDayView = () =>
  render(
    <>
      {calendar}
      <PodcastList />
    </>,
  );

const activations: [
  string,
  (user: UserEvent, mark: HTMLElement) => Promise<void>,
][] = [
  ["the mouse", (user, mark) => user.click(mark)],
  [
    "Enter",
    (user, mark) => {
      mark.focus();
      return user.keyboard("{Enter}");
    },
  ],
  [
    "Space",
    (user, mark) => {
      mark.focus();
      return user.keyboard(" ");
    },
  ],
];

it.each([
  [0, 3, 2],
  [1, 6, 4],
  [2, 6, 4],
  [3, 9, 5],
  [5, 9, 5],
  [6, 12, 7],
  [9, 12, 7],
  [10, 14, 9],
])(
  "sizes a day of %i listens %ipx, %ipx on a phone",
  (count, desktop, phone) => {
    expect(stepFor(daySteps, count)).toMatchObject({ desktop, phone });
  },
);

it.each([
  [0, 3, 3],
  [1, 6, 7],
  [19, 6, 7],
  [20, 9, 10],
  [29, 9, 10],
  [30, 12, 14],
  [39, 12, 14],
  [40, 14, 18],
])(
  "sizes a week of %i listens %ipx, %ipx on a phone",
  (count, desktop, phone) => {
    expect(stepFor(weekSteps, count)).toMatchObject({ desktop, phone });
  },
);

it("shows the current year by day and older years by week, counted in listens", () => {
  render(calendar);

  const year = (name: string) =>
    within(screen.getByRole("group", { name })).getAllByRole("button");
  expect(year("2026: 6 listens")).toHaveLength(365);
  expect(year("2025: 27 listens")).toHaveLength(53);
  expect(year("2024: 1 listen")).toHaveLength(53);
});

it("sizes days and weeks by their own steps", () => {
  render(calendar);

  const markSizes = (name: string) => {
    const { style } = screen.getByRole("button", { name });
    return ["--desktop", "--phone"].map((size) => style.getPropertyValue(size));
  };
  expect(markSizes("2 Jan 2026: 6 listens")).toEqual(["12", "7"]);
  expect(markSizes("Week 11: 27 listens")).toEqual(["9", "10"]);
});

it("draws its marks in the podcasts colours", () => {
  const { container } = render(calendar);

  const { style } = container.firstElementChild as HTMLElement;
  expect(style.getPropertyValue("--heatmap-fill")).toBe("var(--spot-podcasts)");
  expect(style.getPropertyValue("--heatmap-outline")).toBe(
    "var(--spot-podcasts-deep)",
  );
});

it("starts every year as weeks on a phone, opening the current one's days", () => {
  const phone = renderOnPhone(calendar);
  const marks = (name: string) =>
    within(phone.getByRole("group", { name })).getAllByRole("button");

  expect(marks("2026: 6 listens")).toHaveLength(53);
  expect(marks("2025: 27 listens")).toHaveLength(53);
  expect(marks("2024: 1 listen")).toHaveLength(53);

  fireEvent.click(
    phone.getByRole("button", { name: "2026: 6 listens. Show every day" }),
  );

  expect(marks("2026: 6 listens")).toHaveLength(365);
});

it.each(activations)(
  "shows a day's listens in the day view with %s",
  async (_, activate) => {
    const user = userEvent.setup();
    renderWithDayView();

    await activate(
      user,
      screen.getByRole("button", { name: "2 Jan 2026: 6 listens" }),
    );

    expect(fetchMock.mock.calls).toEqual([["/podcasts/day/2026-01-02.json"]]);
    expect(await screen.findByText("Podcast #1")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Fri 2 Jan 2026" }),
    ).toBeInTheDocument();
  },
);

it.each(activations)(
  "shows a week's listens in the day view with %s",
  async (_, activate) => {
    const user = userEvent.setup();
    renderWithDayView();

    await activate(
      user,
      screen.getByRole("button", { name: "Week 11: 27 listens" }),
    );

    expect(fetchMock.mock.calls).toEqual([
      ["/podcasts/day/2025-03-10.json"],
      ["/podcasts/day/2025-03-12.json"],
    ]);
    expect(await screen.findAllByText("Podcast #1")).toHaveLength(2);
    expect(
      screen.getByRole("heading", { name: "10–16 Mar 2025" }),
    ).toBeInTheDocument();
  },
);

it("renders nothing when there are no podcasts", () => {
  const { container } = render(
    <PodcastCalendar aggregated={[]} currentYear={2026} />,
  );

  expect(container).toBeEmptyDOMElement();
});
