import type { ComponentProps } from "react";
import { render, fireEvent } from "@testing-library/react";
import Color from "colorjs.io";
import Calendar, { dayRange, heatSteps } from "./calendar";
import { colours } from "../tokens/tokens";
import { asDomColour } from "../test-support/as-dom-colour";
import { dayFills, heatmapFills, risingCounts } from "../test-support/heatmap";

const spot = "#FFCC00";
const deep = "#A38300";

const renderCalendar = (props: Partial<ComponentProps<typeof Calendar>> = {}) =>
  render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={[spot, deep]}
      responsive={false}
      {...props}
    />,
  );

it("renders the calendar", () => {
  const { container } = renderCalendar({ to: new Date("2022-01-01") });

  expect(container).toHaveTextContent("Jun");
});

it("fires onclick event", () => {
  const mockFn = vi.fn();
  const { container } = renderCalendar({
    to: new Date("2022-01-01"),
    onClick: mockFn,
  });

  const firstDate = container.querySelector("g rect");

  if (firstDate) fireEvent.click(firstDate);
  expect(mockFn).toHaveBeenCalled();
});

const data = [
  [1, 145],
  [2, 280],
  [3, 415],
];
it.each(data)(
  "when there are %i years in the calendar, height is %ipx",
  (years, height) => {
    const { getByTestId } = renderCalendar({
      to: new Date(`${2019 + years}-12-31`),
    });

    expect(getByTestId("calendar-root")).toHaveStyle({
      height: `${height}px`,
      width: "100%",
    });
  },
);

it("labels the months in the text face and ink", () => {
  const { getByText } = renderCalendar();

  const { fontFamily, fill } = getByText("Jun").style;
  expect(fontFamily).toBe("var(--face-text)");
  expect(fill).toBe(asDomColour(colours.ink));
});

it("fills empty days in the wash grey", () => {
  const { container } = renderCalendar();

  expect(dayFills(container)).toEqual(new Set([asDomColour(colours.wash)]));
});

it("shades days in the five heat steps", () => {
  const { container } = renderCalendar({ data: risingCounts(2020) });

  expect(dayFills(container)).toEqual(heatmapFills(spot, deep));
});

it("shades days in the spot when the busiest day has one entry", () => {
  const { container } = renderCalendar({
    data: [{ day: "2020-01-01", value: 1 }],
  });

  expect(dayFills(container)).toEqual(
    new Set([colours.wash, spot].map(asDomColour)),
  );
});

describe("heatSteps", () => {
  const steps = heatSteps(spot, deep);
  const luminance = (colour: string) => new Color(colour).luminance;

  it("starts at the spot", () => {
    expect(asDomColour(steps[0]!)).toBe(asDomColour(spot));
  });

  it("darkens step by step to beyond the deep shade", () => {
    expect(steps).toHaveLength(5);
    const luminances = steps.map(luminance);
    expect(luminances).toEqual([...luminances].sort((a, b) => b - a));
    expect(luminances[4]).toBeLessThan(luminance(deep));
  });
});

it("outlines months in the ground colour, so only the day grid shows", () => {
  const { container } = renderCalendar();

  const outlines = Array.from(container.querySelectorAll("path")).map(
    (month) => month.style.stroke,
  );
  expect(outlines.length).toBeGreaterThan(0);
  expect(new Set(outlines)).toEqual(new Set([asDomColour(colours.ground)]));
});

describe("dayRange", () => {
  it("runs from the first day to the last", () => {
    expect(
      dayRange([
        { day: "2021-03-01", value: 1 },
        { day: "2021-09-01", value: 2 },
        { day: "2022-03-01", value: 1 },
      ]),
    ).toEqual({ from: "2021-03-01", to: "2022-03-01" });
  });

  it("is undefined when there are no days", () => {
    expect(dayRange([])).toBeUndefined();
  });
});
