import { render, fireEvent } from "@testing-library/react";
import Color from "colorjs.io";
import Calendar, { heatSteps } from "./calendar";
import { colours } from "../tokens/tokens";
import { asDomColour } from "../test-support/as-dom-colour";
import { dayFills } from "../test-support/day-fills";

it("renders the calendar", () => {
  const { container } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2022-01-01")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  expect(container).toHaveTextContent("Jun");
});

it("fires onclick event", () => {
  const mockFn = vi.fn();
  const { container } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2022-01-01")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
      onClick={mockFn}
    />,
  );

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
    const { getByTestId } = render(
      <Calendar
        data={[]}
        from={new Date("2020-01-01")}
        to={new Date(`${2019 + years}-12-31`)}
        shades={["#FFCC00", "#A38300"]}
        responsive={false}
      />,
    );

    expect(getByTestId("calendar-root")).toHaveStyle({
      height: `${height}px`,
      width: "100%",
    });
  },
);

it("labels the months in the text face and ink", () => {
  const { getByText } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  const { fontFamily, fill } = getByText("Jun").style;
  expect(fontFamily).toBe("var(--face-text)");
  expect(fill).toBe(asDomColour(colours.ink));
});

it("fills empty days in the wash grey", () => {
  const { container } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  expect(new Set(dayFills(container))).toEqual(
    new Set([asDomColour(colours.wash)]),
  );
});

it("shades days in the five heat steps", () => {
  const { container } = render(
    <Calendar
      data={[1, 3, 5, 7, 9].map((value) => ({
        day: `2020-01-0${value}`,
        value,
      }))}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  expect(new Set(dayFills(container))).toEqual(
    new Set(
      [colours.wash, ...heatSteps("#FFCC00", "#A38300")].map(asDomColour),
    ),
  );
});

it("shades days in the spot when the busiest day has one entry", () => {
  const { container } = render(
    <Calendar
      data={[{ day: "2020-01-01", value: 1 }]}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  expect(new Set(dayFills(container))).toEqual(
    new Set([colours.wash, "#FFCC00"].map(asDomColour)),
  );
});

describe("heatSteps", () => {
  const steps = heatSteps("#FFCC00", "#A38300");
  const luminance = (colour: string) => new Color(colour).luminance;

  it("starts at the spot", () => {
    expect(asDomColour(steps[0])).toBe(asDomColour("#FFCC00"));
  });

  it("darkens step by step to beyond the deep shade", () => {
    expect(steps).toHaveLength(5);
    const luminances = steps.map(luminance);
    expect(luminances).toEqual([...luminances].sort((a, b) => b - a));
    expect(luminances[4]).toBeLessThan(luminance("#A38300"));
  });
});

it("outlines months in the ground colour, so only the day grid shows", () => {
  const { container } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2020-12-31")}
      shades={["#FFCC00", "#A38300"]}
      responsive={false}
    />,
  );

  const outlines = Array.from(container.querySelectorAll("path")).map(
    (month) => month.style.stroke,
  );
  expect(outlines.length).toBeGreaterThan(0);
  expect(new Set(outlines)).toEqual(new Set([asDomColour(colours.ground)]));
});
