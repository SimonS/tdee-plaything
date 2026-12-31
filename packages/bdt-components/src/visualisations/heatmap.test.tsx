import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Heatmap from "./heatmap";
import "../tokens/tokens.css";

const steps = [
  { from: 0, desktop: 3, phone: 2 },
  { from: 1, desktop: 14, phone: 9 },
];

const renderHeatmap = (data = [{ day: "2025-01-01", value: 1 }]) =>
  render(
    <Heatmap
      data={data}
      currentYear={2026}
      spot="podcasts"
      noun={{ one: "listen", many: "listens" }}
      daySteps={steps}
      weekSteps={steps}
      onSelect={() => {}}
      onSelectWeek={() => {}}
    />,
  );

const day = (date: string) =>
  screen.getByRole("button", { name: `${date} 2026: 0 listens` });

const week = (name: string) => screen.getByRole("button", { name });

it("takes its colour and wording from its caller", () => {
  const { container } = renderHeatmap();

  expect(week("Week 1: 1 listen")).toBeInTheDocument();
  const { style } = container.firstElementChild as HTMLElement;
  expect(style.getPropertyValue("--heatmap-fill")).toBe("var(--spot-podcasts)");
  expect(style.getPropertyValue("--heatmap-outline")).toBe(
    "var(--spot-podcasts-deep)",
  );
});

it("separates the thousands in its counts", () => {
  renderHeatmap([
    { day: "2025-01-01", value: 1000 },
    { day: "2025-01-02", value: 512 },
  ]);

  expect(
    screen.getByRole("button", {
      name: "2025: 1,512 listens. Show every day",
    }),
  ).toBeInTheDocument();
});

it.each([
  ["newest", ["2026-01-02", "2025-03-12", "2024-05-01"]],
  ["oldest", ["2024-05-01", "2025-03-12", "2026-01-02"]],
])(
  "goes back to the first year logged when given the %s day first",
  (_, days) => {
    renderHeatmap(days.map((day) => ({ day, value: 1 })));

    expect(
      screen
        .getAllByRole("group")
        .map((group) => group.getAttribute("aria-label")),
    ).toEqual(["2026: 1 listen", "2025: 1 listen", "2024: 1 listen"]);
  },
);

it("leaves nothing on the page before the first day is logged", () => {
  const { container } = renderHeatmap([]);

  expect(container).toBeEmptyDOMElement();
});

it("names the months along the current year", () => {
  const { container } = renderHeatmap();

  expect(
    [...container.querySelectorAll("[data-month]")].map(
      (month) => month.textContent,
    ),
  ).toEqual([
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]);
});

it("places each day by week and weekday, and by month and day of the month", () => {
  renderHeatmap();

  const { style } = day("12 Mar");
  expect(
    ["--week", "--weekday", "--month", "--day"].map((name) =>
      style.getPropertyValue(name),
    ),
  ).toEqual(["11", "4", "3", "12"]);
});

it("places each month's name under the week it starts in", () => {
  const { container } = renderHeatmap();

  const march = container.querySelectorAll<HTMLElement>("[data-month]")[2]!;
  expect(march.style.getPropertyValue("--week")).toBe("9");
  expect(march.style.getPropertyValue("--month")).toBe("3");
});

it("folds weeks into quarters of 13, the 53rd joining the last", () => {
  renderHeatmap();

  const place = (name: string) => {
    const { style } = week(name);
    return ["--quarter", "--week-of-quarter"].map((property) =>
      style.getPropertyValue(property),
    );
  };
  expect(place("Week 1: 1 listen")).toEqual(["1", "1"]);
  expect(place("Week 13: 0 listens")).toEqual(["1", "13"]);
  expect(place("Week 14: 0 listens")).toEqual(["2", "1"]);
  expect(place("Week 52: 0 listens")).toEqual(["4", "13"]);
  expect(place("Week 53: 0 listens")).toEqual(["4", "14"]);
});

it("is one tab stop a year, so the rest of the page stays in reach", async () => {
  const user = userEvent.setup();
  renderHeatmap();

  await user.tab();
  expect(day("1 Jan")).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: /^2025/ })).toHaveFocus();
  await user.tab();
  expect(week("Week 1: 1 listen")).toHaveFocus();
  await user.tab();
  expect(document.body).toHaveFocus();
});

it.each([
  ["{ArrowDown}", "16 Jan"],
  ["{ArrowUp}", "14 Jan"],
  ["{ArrowRight}", "22 Jan"],
  ["{ArrowLeft}", "8 Jan"],
  ["{Home}", "1 Jan"],
  ["{End}", "31 Dec"],
  ["a", "15 Jan"],
])("moves between days with %s", async (key, expected) => {
  const user = userEvent.setup();
  renderHeatmap();

  await user.click(day("15 Jan"));
  await user.keyboard(key);

  expect(day(expected)).toHaveFocus();
});

it.each([
  ["1 Jan", "{ArrowUp}"],
  ["1 Jan", "{ArrowLeft}"],
  ["31 Dec", "{ArrowDown}"],
  ["31 Dec", "{ArrowRight}"],
])("stays on %s with %s", async (date, key) => {
  const user = userEvent.setup();
  renderHeatmap();

  await user.click(day(date));
  await user.keyboard(key);

  expect(day(date)).toHaveFocus();
});

it("keeps the arrow keys from scrolling the page", async () => {
  const user = userEvent.setup();
  const pressed = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
  document.addEventListener("keydown", pressed);
  renderHeatmap();

  await user.click(day("15 Jan"));
  await user.keyboard("{ArrowDown}{Tab}");
  document.removeEventListener("keydown", pressed);

  expect(pressed.mock.results.map(({ value }) => value)).toEqual([true, false]);
});

it("comes back to the day last reached", async () => {
  const user = userEvent.setup();
  renderHeatmap();

  await user.click(day("15 Jan"));
  await user.keyboard("{ArrowDown}");
  await user.tab();
  await user.tab({ shift: true });

  expect(day("16 Jan")).toHaveFocus();
});

it("moves week by week in a folded year", async () => {
  const user = userEvent.setup();
  renderHeatmap();

  week("Week 1: 1 listen").focus();
  await user.keyboard("{ArrowRight}");
  expect(week("Week 2: 0 listens")).toHaveFocus();
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(week("Week 4: 0 listens")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(week("Week 3: 0 listens")).toHaveFocus();
  await user.keyboard("{ArrowUp}");
  expect(week("Week 2: 0 listens")).toHaveFocus();
});

it("gives a past year a target a thumb can hit", () => {
  renderHeatmap();

  expect(screen.getByRole("button", { name: /^2025/ })).toHaveStyle({
    minHeight: "44px",
  });
});
