import { render, fireEvent } from "@testing-library/react";
import Calendar from "./calendar";
import { colours } from "../tokens/tokens";
import { asDomColour } from "../test-support/as-dom-colour";

it("renders the calendar", () => {
  const { container } = render(
    <Calendar
      data={[]}
      from={new Date("2020-01-01")}
      to={new Date("2022-01-01")}
      colour="currentColor"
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
      colour="currentColor"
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
        colour="currentColor"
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
      colour="currentColor"
      responsive={false}
    />,
  );

  const { fontFamily, fill } = getByText("Jun").style;
  expect(fontFamily).toBe("var(--face-text)");
  expect(fill).toBe(asDomColour(colours.ink));
});
