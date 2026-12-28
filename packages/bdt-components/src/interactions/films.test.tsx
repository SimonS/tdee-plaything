import type { FilmSummary } from "@tdee/types/src/bdt";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { renderOnPhone } from "../test-support/phone";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { stepFor } from "../visualisations/heatmap-year";
import FilmsByDay, { daySteps, weekSteps } from "./films";

const fetchMock = stubFetch();

beforeEach(() => {
  fetchMock.mockReturnValue(
    respondWith(200, [{ filmTitle: "Film #1", meta: { image: "" } }]),
  );
});

const film = (filmTitle: string): FilmSummary => ({
  watchedDate: "2026-01-02",
  hasReview: true,
  filmTitle,
  year: 2021,
  rating: 3,
  reviewLink: "",
  meta: { image: "" },
});

const latest = {
  day: "2026-01-02",
  entries: [film("Latest #1"), film("Latest #2"), film("Latest #3")],
};

const aggregated = [
  { day: "2023-05-01", value: 1 },
  { day: "2025-03-10", value: 1 },
  { day: "2025-03-12", value: 2 },
  { day: "2026-01-02", value: 3 },
];

const filmsByDay = (
  <FilmsByDay latest={latest} aggregated={aggregated} currentYear={2026} />
);

const renderFilms = () => render(filmsByDay);

const yearButton = (year: number) =>
  screen.getByRole("button", { name: new RegExp(`^${year}: `) });

const year = (name: string) => screen.getByRole("group", { name });

const markSizes = (mark: HTMLElement) =>
  ["--desktop", "--phone"].map((size) => mark.style.getPropertyValue(size));

it.each([
  [0, 3, 2],
  [1, 7, 4],
  [2, 10, 6],
  [3, 14, 9],
  [4, 14, 9],
])("sizes a day of %i films %ipx, %ipx on a phone", (count, desktop, phone) => {
  expect(stepFor(daySteps, count)).toMatchObject({ desktop, phone });
});

it.each([
  [0, 3, 3],
  [1, 6, 7],
  [2, 9, 10],
  [3, 9, 10],
  [4, 12, 14],
  [5, 12, 14],
  [6, 14, 18],
  [7, 14, 18],
])(
  "sizes a week of %i films %ipx, %ipx on a phone",
  (count, desktop, phone) => {
    expect(stepFor(weekSteps, count)).toMatchObject({ desktop, phone });
  },
);

it("shows every day of the current year, named with its date and count", () => {
  renderFilms();

  const current = within(year("2026: 3 films"));
  expect(current.getAllByRole("button")).toHaveLength(365);
  expect(
    current.getByRole("button", { name: "2 Jan 2026: 3 films" }),
  ).toBeInTheDocument();
  expect(
    current.getByRole("button", { name: "31 Dec 2026: 0 films" }),
  ).toBeInTheDocument();
});

it("lists every year from the current one back to the first, gaps included", () => {
  renderFilms();

  expect(
    screen
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-label")),
  ).toEqual([
    "2026: 3 films",
    "2025: 3 films",
    "2024: 0 films",
    "2023: 1 film",
  ]);
});

it("shows the current year before its first film", () => {
  render(
    <FilmsByDay latest={latest} aggregated={aggregated} currentYear={2027} />,
  );

  expect(within(year("2027: 0 films")).getAllByRole("button")).toHaveLength(
    365,
  );
  expect(yearButton(2026)).toHaveAttribute("aria-expanded", "false");
});

it("shows an older year as a mark a week, named with its number and total", () => {
  renderFilms();

  const weeks = within(year("2025: 3 films"));
  expect(weeks.getAllByRole("button")).toHaveLength(53);
  expect(
    weeks.getByRole("button", { name: "Week 11: 3 films" }),
  ).toHaveAttribute("data-counted", "true");
  expect(
    weeks.getByRole("button", { name: "Week 12: 0 films" }),
  ).toHaveAttribute("data-counted", "false");
});

it("sizes each mark by its count", () => {
  renderFilms();

  expect(
    markSizes(screen.getByRole("button", { name: "2 Jan 2026: 3 films" })),
  ).toEqual(["14", "9"]);
  expect(
    markSizes(screen.getByRole("button", { name: "3 Jan 2026: 0 films" })),
  ).toEqual(["3", "2"]);
  expect(
    markSizes(screen.getByRole("button", { name: "Week 11: 3 films" })),
  ).toEqual(["9", "10"]);
});

it("opens an older year's days and folds them again with the mouse", async () => {
  const user = userEvent.setup();
  renderFilms();
  expect(yearButton(2025)).toHaveAttribute("aria-expanded", "false");
  expect(yearButton(2025)).toHaveAccessibleName(
    "2025: 3 films. Show every day",
  );

  await user.click(yearButton(2025));

  expect(yearButton(2025)).toHaveAttribute("aria-expanded", "true");
  expect(yearButton(2025)).toHaveAccessibleName("2025: 3 films. Show by week");
  expect(within(year("2025: 3 films")).getAllByRole("button")).toHaveLength(
    365,
  );
  expect(yearButton(2024)).toHaveAttribute("aria-expanded", "false");

  await user.click(yearButton(2025));

  expect(yearButton(2025)).toHaveAttribute("aria-expanded", "false");
  expect(within(year("2025: 3 films")).getAllByRole("button")).toHaveLength(53);
});

it.each(["{Enter}", " "])(
  "opens an older year with the key '%s'",
  async (key) => {
    const user = userEvent.setup();
    renderFilms();

    yearButton(2025).focus();
    await user.keyboard(key);

    expect(yearButton(2025)).toHaveAttribute("aria-expanded", "true");
  },
);

it("shows only days for the current year on a wide screen", () => {
  renderFilms();

  expect(screen.queryByRole("button", { name: /^2026: / })).toBeNull();
  expect(screen.getByText("2026", { selector: "span" })).toBeVisible();
  expect(screen.queryByText("2025", { selector: "span" })).toBeNull();
  expect(screen.getAllByRole("group", { name: "2026: 3 films" })).toHaveLength(
    1,
  );
});

it("starts every year as weeks on a phone, opening and folding its days", () => {
  const phone = renderOnPhone(filmsByDay);
  const toggle = () => phone.getByRole("button", { name: /^2026: / });
  const marks = () =>
    within(phone.getByRole("group", { name: "2026: 3 films" })).getAllByRole(
      "button",
    );

  expect(phone.getAllByRole("group")).toHaveLength(4);
  expect(phone.queryByText("2026", { selector: "span" })).not.toBeVisible();
  expect(toggle()).toHaveTextContent("2026");
  expect(toggle()).toHaveAttribute("aria-expanded", "false");
  expect(marks()).toHaveLength(53);

  fireEvent.click(toggle());

  expect(toggle()).toHaveAttribute("aria-expanded", "true");
  expect(marks()).toHaveLength(365);

  fireEvent.click(toggle());

  expect(marks()).toHaveLength(53);
});

it("shows a clicked day's films in the day view", async () => {
  const user = userEvent.setup();
  renderFilms();

  await user.click(screen.getByRole("button", { name: "2 Jan 2026: 3 films" }));

  expect(fetchMock).toHaveBeenCalledWith("/films/day/2026-01-02.json");
  expect(await screen.findByText("Film #1")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Fri 2 Jan 2026" }),
  ).toBeInTheDocument();
});

it.each(["{Enter}", " "])(
  "shows a day's films in the day view with the key '%s'",
  async (key) => {
    const user = userEvent.setup();
    renderFilms();

    screen.getByRole("button", { name: "2 Jan 2026: 3 films" }).focus();
    await user.keyboard(key);

    expect(fetchMock).toHaveBeenCalledWith("/films/day/2026-01-02.json");
    expect(await screen.findByText("Film #1")).toBeInTheDocument();
  },
);

it.each([
  ["the mouse", (user: UserEvent, week: HTMLElement) => user.click(week)],
  [
    "Enter",
    (user: UserEvent, week: HTMLElement) => {
      week.focus();
      return user.keyboard("{Enter}");
    },
  ],
])("shows a week's films in the day view with %s", async (_, activate) => {
  const user = userEvent.setup();
  renderFilms();

  await activate(
    user,
    screen.getByRole("button", { name: "Week 11: 3 films" }),
  );

  expect(fetchMock.mock.calls).toEqual([
    ["/films/day/2025-03-10.json"],
    ["/films/day/2025-03-12.json"],
  ]);
  expect(await screen.findAllByText("Film #1")).toHaveLength(2);
  expect(
    screen.getByRole("heading", { name: "10–16 Mar 2025" }),
  ).toBeInTheDocument();
});

it("says so when a week has no films", async () => {
  const user = userEvent.setup();
  renderFilms();

  await user.click(
    screen.getAllByRole("button", { name: "Week 12: 0 films" })[0]!,
  );

  expect(fetchMock).not.toHaveBeenCalled();
  expect(await screen.findByText("No films watched")).toBeInTheDocument();
});

it("opens on the latest day's films, above the heatmap, without fetching them", () => {
  renderFilms();

  const heading = screen.getByRole("heading", { name: "Fri 2 Jan 2026" });
  expect(
    screen.getAllByRole("article").map((entry) => entry.textContent),
  ).toEqual([
    expect.stringContaining("Latest #1"),
    expect.stringContaining("Latest #2"),
    expect.stringContaining("Latest #3"),
  ]);
  expect(
    heading.compareDocumentPosition(year("2026: 3 films")) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("says there are none, with no heatmap, before the first film", () => {
  render(<FilmsByDay aggregated={[]} currentYear={2026} />);

  expect(screen.getByText("No films watched")).toBeInTheDocument();
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.queryByRole("group")).toBeNull();
});

it("says so when a day's films can't be loaded", async () => {
  fetchMock.mockReturnValue(respondWith(500));
  const user = userEvent.setup();
  renderFilms();

  await user.click(screen.getByRole("button", { name: "2 Jan 2026: 3 films" }));

  expect(
    await screen.findByText("Couldn't load these films. Try again."),
  ).toBeInTheDocument();
});

it("draws its marks in the films colours", () => {
  const { container } = renderFilms();

  const { style } = container.querySelector<HTMLElement>(
    "[style*='--heatmap-fill']",
  )!;
  expect(style.getPropertyValue("--heatmap-fill")).toBe("var(--spot-films)");
});
