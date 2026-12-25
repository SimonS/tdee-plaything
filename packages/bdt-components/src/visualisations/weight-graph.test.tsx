import { fireEvent, render, waitFor } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeightGraph from "./weight-graph";
import { colours } from "../tokens/tokens";

vi.mock("recharts", async (importOriginal) => {
  const { withFixedSizeChart } =
    await import("../test-support/fixed-size-chart");
  return withFixedSizeChart(await importOriginal<typeof import("recharts")>());
});

const daily = (count: number, from = new Date(2020, 0, 1, 8)) =>
  Array.from({ length: count }, (_, i): CalculatedWeighin => {
    const day = new Date(from);
    day.setDate(day.getDate() + i);
    return {
      weighinTime: day.toISOString(),
      weight: 80 + (i % 3),
      bodyFatPercentage: 25,
      averageWeight: 81,
    };
  });

const both = { weighIns: true, average: true, bodyFat: false };

const dots = (container: HTMLElement) =>
  Array.from(container.querySelectorAll(".recharts-dot"));

const curves = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("path.recharts-line-curve"));

const labels = (container: HTMLElement, axis: "xAxis" | "yAxis") =>
  Array.from(
    container.querySelectorAll(
      `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`,
    ),
  ).map((tick) => tick.textContent);

describe("WeightGraph", () => {
  it("draws a dot in ink for each weigh-in, and none for the average", () => {
    const { container } = render(
      <WeightGraph weighins={daily(10)} range="1 month" series={both} />,
    );

    expect(dots(container)).toHaveLength(10);
    for (const dot of dots(container)) {
      expect(dot).toHaveAttribute("fill", colours.ink);
    }
  });

  it("draws the average alone as a line, curved without overshooting, in the deep shade", () => {
    const weighins = daily(3).map((weighin, i) => ({
      ...weighin,
      averageWeight: [80, 82, 81][i]!,
    }));

    const { container } = render(
      <WeightGraph weighins={weighins} range="1 month" series={both} />,
    );

    const lines = curves(container).filter(
      (curve) => curve.getAttribute("stroke") !== "none",
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveAttribute("stroke", colours.spotWeighInsDeep);
    const curve = lines[0]!.getAttribute("d")!;
    expect(curve).toMatch(/^M[\d.,]+C[\d.,]+C[\d.,]+$/);
  });

  it("draws only the weigh-ins in its range", () => {
    const { container } = render(
      <WeightGraph weighins={daily(100)} range="1 month" series={both} />,
    );

    expect(dots(container)).toHaveLength(32);
  });

  it.each([
    [150, 3.5],
    [151, 1.5],
  ])("draws %i weigh-ins as dots of radius %d", (count, radius) => {
    const { container } = render(
      <WeightGraph weighins={daily(count)} range="Max" series={both} />,
    );

    expect(dots(container)[0]).toHaveAttribute("r", String(radius));
  });

  it("leaves out the average when it's off", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(3)}
        range="1 month"
        series={{ ...both, average: false }}
      />,
    );

    expect(dots(container)).toHaveLength(3);
    expect(curves(container).map((c) => c.getAttribute("stroke"))).toEqual([
      "none",
    ]);
  });

  it("leaves out the weigh-ins when they're off", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(3)}
        range="1 month"
        series={{ ...both, weighIns: false }}
      />,
    );

    expect(dots(container)).toHaveLength(0);
    expect(curves(container)).toHaveLength(1);
  });

  it("labels a short range with four days, evenly spread from first to last", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(13, new Date(2020, 1, 1, 8))}
        range="1 month"
        series={both}
      />,
    );

    expect(labels(container, "xAxis")).toEqual([
      "1 Feb",
      "5 Feb",
      "9 Feb",
      "13 Feb",
    ]);
  });

  it.each([
    [366, ["1 Jan", "2 May", "1 Sep", "1 Jan"]],
    [367, ["Jan 2020", "May 2020", "Sep 2020", "Jan 2021"]],
  ])("labels a span of %i days with %j", (days, expected) => {
    const [first] = daily(1);
    const [last] = daily(1, new Date(2020, 0, 1 + days, 8));

    const { container } = render(
      <WeightGraph weighins={[first!, last!]} range="Max" series={both} />,
    );

    expect(labels(container, "xAxis")).toEqual(expected);
  });

  it("labels each day once when the weigh-ins cover only two", () => {
    const { container } = render(
      <WeightGraph weighins={daily(2)} range="1 week" series={both} />,
    );

    expect(labels(container, "xAxis")).toEqual(["1 Jan", "2 Jan"]);
    const firstLabel = container.querySelector(
      ".recharts-xAxis-tick-labels text",
    );
    expect(firstLabel!.getAttribute("x")).toBe(
      dots(container)[0]!.getAttribute("cx"),
    );
  });

  it("draws body fat as a dotted line on its own percentage axis", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(3).map((weighin, i) => ({
          ...weighin,
          bodyFatPercentage: [20.1, 20.9, 20.4][i]!,
        }))}
        range="1 month"
        series={{ weighIns: false, average: false, bodyFat: true }}
      />,
    );

    const [line, ...others] = curves(container);
    expect(others).toHaveLength(0);
    expect(dots(container)).toHaveLength(0);
    expect(line).toHaveAttribute("stroke", colours.muted);
    expect(line).toHaveAttribute("stroke-dasharray", "1 6");
    const ticks = labels(container, "yAxis");
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.every((tick) => /^\d+%$/.test(tick!))).toBe(true);
  });

  it("has no percentage axis without body fat", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} range="1 month" series={both} />,
    );

    expect(labels(container, "yAxis").join()).not.toContain("%");
  });

  it("labels a single weigh-in's day once", () => {
    const { container } = render(
      <WeightGraph weighins={daily(1)} range="1 month" series={both} />,
    );

    expect(labels(container, "xAxis")).toEqual(["1 Jan"]);
  });

  it.each([
    { weights: [78.4, 85.7, 80.1], within: [70, 95] },
    { weights: [80.1, 80.9, 80.4], within: [79, 85] },
  ])(
    "labels $weights in evenly spaced whole kilograms that fit closely round them",
    ({ weights, within: [lowest, highest] }) => {
      const weighins = daily(3).map((weighin, i) => ({
        ...weighin,
        weight: weights[i]!,
      }));

      const { container } = render(
        <WeightGraph
          weighins={weighins}
          range="1 month"
          series={{ ...both, average: false }}
        />,
      );

      const ticks = labels(container, "yAxis").map(Number);
      const steps = ticks.slice(1).map((tick, i) => tick - ticks[i]!);
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(new Set(steps).size).toBe(1);
      expect(ticks[0]).toBeGreaterThanOrEqual(lowest!);
      expect(ticks[0]).toBeLessThanOrEqual(Math.min(...weights));
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(Math.max(...weights));
      expect(ticks.at(-1)).toBeLessThanOrEqual(highest!);
    },
  );

  it.each([
    { weighIns: true, average: false, bodyFat: false },
    { weighIns: false, average: true, bodyFat: false },
    { weighIns: false, average: false, bodyFat: true },
  ])("rules a line at every label for %j", (series) => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} range="1 month" series={series} />,
    );

    const heights = (selector: string, attribute: string) =>
      Array.from(container.querySelectorAll(selector)).map((element) =>
        Number(element.getAttribute(attribute)),
      );
    const labelled = heights(".recharts-yAxis-tick-labels text", "y");
    expect(labelled.length).toBeGreaterThan(2);
    expect(heights(".recharts-cartesian-grid-horizontal line", "y1")).toEqual(
      labelled,
    );
  });

  it("rules only across, not down", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} range="1 month" series={both} />,
    );

    expect(
      container.querySelector(".recharts-cartesian-grid-horizontal"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".recharts-cartesian-grid-vertical"),
    ).toBeNull();
  });

  it("has no legend", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} range="1 month" series={both} />,
    );

    expect(container.querySelector(".recharts-legend-wrapper")).toBeNull();
  });

  it("names a day's weigh-in and average when reached by keyboard", async () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(1)}
        range="1 month"
        series={{ ...both, bodyFat: true }}
      />,
    );

    fireEvent.focus(container.querySelector(".recharts-surface")!);

    const tooltip = container.querySelector(".recharts-tooltip-wrapper");
    await waitFor(() => expect(tooltip).toHaveTextContent("Wed 1 Jan 2020"));
    expect(tooltip).toHaveTextContent("Weigh-in : 80 kg");
    expect(tooltip).toHaveTextContent("Average : 81 kg");
    expect(tooltip).toHaveTextContent("Body fat : 25%");
  });

  it("says so when there are no weigh-ins", () => {
    const { getByText } = render(
      <WeightGraph weighins={[]} range="1 month" series={both} />,
    );

    expect(getByText("No data to display")).toBeInTheDocument();
  });
});
