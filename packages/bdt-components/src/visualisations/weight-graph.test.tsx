import React from "react";
import { fireEvent, render } from "@testing-library/react";
import WeightGraph from "./weight-graph";
import { colours } from "../tokens/tokens";
import type { Weighin, CalculatedWeighin } from "@tdee/types/src/bdt";

vi.mock("recharts", async (importOriginal) => {
  const OriginalModule = await importOriginal<typeof import("recharts")>();
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={400} aspect={1}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

const getPaths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("path"));

const getDots = (container: HTMLElement) =>
  Array.from(container.querySelectorAll(".recharts-dot"));

const generateWeighins = (n: number) => {
  let weighins: Weighin[] = [];
  let date = new Date("2020-01-01");
  for (let i = 0; i < n; i++) {
    weighins.push({
      weighinTime: date.toISOString(),
      weight: i + 1,
      bodyFatPercentage: 25,
    });
    date.setDate(date.getDate() + 1);
  }
  return weighins;
};

const localIso = (
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0,
  seconds = 0,
) => new Date(year, month - 1, day, hours, minutes, seconds).toISOString();

const weighinAt = (weighinTime: string, weight = 80): Weighin => ({
  weighinTime,
  weight,
  bodyFatPercentage: 25,
});

const dotPositions = (container: HTMLElement) =>
  getDots(container).map((dot) => Number(dot.getAttribute("cx")));

describe("basic weight graph rendering", () => {
  const renderThreeDays = (maxWeight = 100) => {
    const weighins: Weighin[] = [
      {
        weighinTime: "2020-01-01T00:00:00.000Z",
        weight: maxWeight,
        bodyFatPercentage: 25,
      },
      {
        weighinTime: "2020-01-02T00:00:00.000Z",
        weight: 90,
        bodyFatPercentage: 25,
      },
      {
        weighinTime: "2020-01-03T00:00:00.000Z",
        weight: 90,
        bodyFatPercentage: 24,
      },
    ];

    return render(<WeightGraph weighins={weighins} responsive={false} />);
  };

  it("renders the graph", () => {
    const { container } = renderThreeDays();

    expect(
      container.getElementsByClassName("recharts-surface").length,
    ).toBeGreaterThan(0);
  });

  it("adds an appropriate threshold to the y axis", () => {
    const { getAllByText } = renderThreeDays();

    expect(getAllByText("100.1").length).toBeGreaterThan(0);
  });

  it("renders correct number of weighin dots", () => {
    const { container } = renderThreeDays();

    const dots = getDots(container);
    expect(dots).toHaveLength(3);
  });

  it("renders renders no dots if there are more than 31", () => {
    const weighins = generateWeighins(32);

    const { container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    const dots = getDots(container);
    expect(dots).toHaveLength(0);
  });

  const renderEveryLine = (count: number) => {
    const weighins = generateWeighins(count).map((weighin) => ({
      ...weighin,
      weightTrend: weighin.weight,
    }));
    const view = render(<WeightGraph weighins={weighins} responsive={false} />);
    fireEvent.click(view.getByLabelText("Bodyfat"));
    return view;
  };

  it("draws a dot for each of 31 weigh-ins on every line", () => {
    const { container } = renderEveryLine(31);

    expect(getDots(container)).toHaveLength(93);
  });

  it("draws no dots on any line for 32 weigh-ins", () => {
    const { container } = renderEveryLine(32);

    expect(getDots(container)).toHaveLength(0);
  });

  it("filters using from", () => {
    const weighins = generateWeighins(3);

    const { container } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
        }}
      />,
    );

    expect(getDots(container)).toHaveLength(2);
  });

  it("filters using to", () => {
    const weighins = generateWeighins(5);

    const { container } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          to: "2020-01-02",
        }}
      />,
    );

    expect(getDots(container)).toHaveLength(2);
  });

  it("keeps weigh-ins from the start of the first day to the last second of the last", () => {
    const weighins = [
      weighinAt(localIso(2020, 1, 1, 23, 59, 59)),
      weighinAt(localIso(2020, 1, 2)),
      weighinAt(localIso(2020, 1, 3, 23, 59, 59)),
      weighinAt(localIso(2020, 1, 4)),
    ];

    const { container } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{ from: "2020-01-02T00:00:00", to: "2020-01-03T00:00:00" }}
      />,
    );

    expect(getDots(container)).toHaveLength(2);
  });

  it("draws weigh-ins given out of order in time order", () => {
    const weighins = [
      weighinAt(localIso(2020, 1, 3), 90),
      weighinAt(localIso(2020, 1, 1), 80),
      weighinAt(localIso(2020, 1, 2), 85),
    ];

    const { container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    const [first, second, third] = dotPositions(container);
    expect(first).toBeLessThan(second!);
    expect(second).toBeLessThan(third!);
  });

  test("handles empty datasets gracefully", () => {
    const weighins: Weighin[] = [];

    const { getByText } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getByText("No data to display")).toBeTruthy();
  });

  test("works with no date in range", () => {
    const weighins: Weighin[] = generateWeighins(10);

    const { getAllByText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-13T00:00:00.000Z",
        }}
      />,
    );

    expect(getAllByText("weight").length).toBeGreaterThan(0);
  });
});

describe("date axis", () => {
  it("labels a day's tick with its day and month, two digits each", () => {
    const weighins = [5, 6, 7].map((day) => weighinAt(localIso(2020, 3, day)));

    const { getByText } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getByText("05/03", { selector: "tspan" })).toBeInTheDocument();
  });
});

describe("trend lines", () => {
  it("renders a trend line with extra dots", () => {
    const weighins: CalculatedWeighin[] = [
      {
        weighinTime: "2020-01-01T00:00:00.000Z",
        weight: 100,
        bodyFatPercentage: 25,
        weightTrend: 100,
      },
      {
        weighinTime: "2020-01-02T00:00:00.000Z",
        weight: 95,
        bodyFatPercentage: 25,
        weightTrend: 90,
      },
      {
        weighinTime: "2020-01-03T00:00:00.000Z",
        weight: 90,
        bodyFatPercentage: 24,
        weightTrend: 90,
      },
    ];

    const { container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    const dots = getDots(container);
    expect(dots).toHaveLength(6);
  });

  it("adjust thresholds for trend line", () => {
    const weighins: CalculatedWeighin[] = [
      {
        weighinTime: "2020-01-01T00:00:00.000Z",
        weight: 100,
        bodyFatPercentage: 25,
        weightTrend: 110,
      },
      {
        weighinTime: "2020-01-02T00:00:00.000Z",
        weight: 95,
        bodyFatPercentage: 25,
        weightTrend: 90,
      },
      {
        weighinTime: "2020-01-03T00:00:00.000Z",
        weight: 90,
        bodyFatPercentage: 24,
        weightTrend: 80,
      },
    ];

    const { getAllByText } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getAllByText("110.1").length).toBeGreaterThan(0);

    expect(getAllByText("79.9").length).toBeGreaterThan(0);
  });

  test("trend line is dashed", () => {
    const weighins: CalculatedWeighin[] = [
      {
        weighinTime: "2020-01-01T00:00:00.000Z",
        weight: 100,
        bodyFatPercentage: 25,
        weightTrend: 110,
      },
      {
        weighinTime: "2020-01-02T00:00:00.000Z",
        weight: 95,
        bodyFatPercentage: 25,
        weightTrend: 90,
      },
      {
        weighinTime: "2020-01-03T00:00:00.000Z",
        weight: 90,
        bodyFatPercentage: 24,
        weightTrend: 80,
      },
    ];

    const { container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    const paths = getPaths(container);
    expect(
      paths.filter((path) => path.getAttribute("stroke-dasharray")),
    ).toHaveLength(1);
  });
});

describe("date selector", () => {
  it("displays to and from fields", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getByLabelText("From")).toBeVisible();
    expect(getByLabelText("To")).toBeVisible();
  });

  it("to and from are populated with the filter values", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
          to: "2020-01-05",
        }}
      />,
    );

    expect(getByLabelText("From")).toHaveValue("Thu 2 Jan 2020");
    expect(getByLabelText("To")).toHaveValue("Sun 5 Jan 2020");
  });

  it("leaves to and from empty without a filter", () => {
    const { getByLabelText } = render(
      <WeightGraph weighins={generateWeighins(10)} responsive={false} />,
    );

    expect(getByLabelText("From")).toHaveValue("");
    expect(getByLabelText("To")).toHaveValue("");
  });

  it("shows every weigh-in, with to and from empty, once the range is cleared", () => {
    const { getByText, getByLabelText, container } = render(
      <WeightGraph
        weighins={generateWeighins(10)}
        responsive={false}
        filter={{ from: "2020-01-02T00:00:00", to: "2020-01-02T00:00:00" }}
      />,
    );
    expect(getDots(container)).toHaveLength(1);

    fireEvent.click(getByText("Change dates"));
    fireEvent.click(getByText("2"));

    expect(getByLabelText("From")).toHaveValue("");
    expect(getByLabelText("To")).toHaveValue("");
    expect(getDots(container)).toHaveLength(10);
  });

  it("date selector focused on current month", () => {
    const weighins = generateWeighins(10);

    const { getByText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
          to: "2020-01-05",
        }}
      />,
    );

    fireEvent.click(getByText("Change dates"));

    expect(getByText("January 2020")).toBeVisible();
  });

  it("date selector affects the graph", () => {
    const weighins = generateWeighins(10);

    const { getByText, getByLabelText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
          to: "2020-01-05",
        }}
      />,
    );

    fireEvent.click(getByText("Change dates"));

    fireEvent.click(getByText("1"));
    fireEvent.click(getByText("16"));

    expect(getByLabelText("From")).toHaveValue("Wed 1 Jan 2020");
    expect(getByLabelText("To")).toHaveValue("Thu 16 Jan 2020");
  });

  it("hides date selector initially", () => {
    const weighins = generateWeighins(10);

    const { queryAllByText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
          to: "2020-01-05",
        }}
      />,
    );

    expect(queryAllByText("January 2020")).toHaveLength(0);
  });

  it("clicking change dates opens the datepicker", () => {
    const weighins = generateWeighins(10);

    const { getByText } = render(
      <WeightGraph
        weighins={weighins}
        responsive={false}
        filter={{
          from: "2020-01-02",
          to: "2020-01-05",
        }}
      />,
    );

    fireEvent.click(getByText("Change dates"));

    expect(getByText("January 2020")).toBeVisible();
  });
});

describe("line picker", () => {
  it("displays checkboxes for line controls", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getByLabelText("Weight")).toBeVisible();
    expect(getByLabelText("Weight Trend")).toBeVisible();
    expect(getByLabelText("Bodyfat")).toBeVisible();
  });

  const hasLegendText = (container: HTMLElement, text: string) =>
    [...container.querySelectorAll(".recharts-legend-item-text")].filter(
      (i) => i.textContent === text,
    ).length > 0;

  it("sets expected initial state", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText, container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    expect(getByLabelText("Weight")).toBeChecked();
    expect(getByLabelText("Weight Trend")).toBeChecked();
    expect(getByLabelText("Bodyfat")).not.toBeChecked();

    expect(
      container.querySelectorAll(".recharts-line path.recharts-line-curve"),
    ).toHaveLength(2);

    expect(hasLegendText(container, "weight")).toBeTruthy();
    expect(hasLegendText(container, "weightTrend")).toBeTruthy();
    expect(hasLegendText(container, "bodyFatPercentage")).toBeFalsy();
  });

  it("checking the bodyfat box shows the bfp line", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText, container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    fireEvent.click(getByLabelText("Bodyfat"));

    expect(
      container.querySelectorAll(".recharts-line path.recharts-line-curve"),
    ).toHaveLength(3);

    expect(hasLegendText(container, "bodyFatPercentage")).toBeTruthy();
  });

  it("unchecking only the trend box hides the trend and keeps the weight line", () => {
    const { getByLabelText, container } = render(
      <WeightGraph weighins={generateWeighins(10)} responsive={false} />,
    );

    fireEvent.click(getByLabelText("Weight Trend"));

    expect(hasLegendText(container, "weight")).toBeTruthy();
    expect(hasLegendText(container, "weightTrend")).toBeFalsy();
  });

  it("unchecking the weight and trend boxes hides the respective lines", () => {
    const weighins = generateWeighins(10);

    const { getByLabelText, container } = render(
      <WeightGraph weighins={weighins} responsive={false} />,
    );

    fireEvent.click(getByLabelText("Weight"));
    fireEvent.click(getByLabelText("Weight Trend"));

    expect(
      container.querySelectorAll(".recharts-line path.recharts-line-curve"),
    ).toHaveLength(0);

    expect(hasLegendText(container, "weight")).toBeFalsy();
    expect(hasLegendText(container, "weightTrend")).toBeFalsy();
  });
});

describe("line colours", () => {
  it("draws weight, trend and body fat in their own colours", () => {
    const { getByLabelText, container } = render(
      <WeightGraph weighins={generateWeighins(10)} responsive={false} />,
    );

    fireEvent.click(getByLabelText("Bodyfat"));

    const strokes = Array.from(
      container.querySelectorAll(".recharts-line path.recharts-line-curve"),
    ).map((line) => line.getAttribute("stroke"));
    expect(strokes).toEqual([
      colours.spotWeighInsDeep,
      colours.muted,
      colours.spotSpareOneDeep,
    ]);
  });
});
