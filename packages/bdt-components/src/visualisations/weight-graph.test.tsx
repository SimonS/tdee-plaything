import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeightGraph from "./weight-graph";
import { colours } from "../tokens/tokens";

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

const daily = (count: number, from = new Date(2020, 0, 1, 8)) =>
  Array.from({ length: count }, (_, i): CalculatedWeighin => {
    const day = new Date(from);
    day.setDate(day.getDate() + i);
    return {
      weighinTime: day.toISOString(),
      weight: 80 + (i % 3),
      bodyFatPercentage: 25,
      weightTrend: 81,
    };
  });

const both = { weighIns: true, trend: true };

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
  it("draws a dot in ink for each weigh-in, and none for the trend", () => {
    const { container } = render(
      <WeightGraph weighins={daily(10)} range="2 weeks" series={both} />,
    );

    expect(dots(container)).toHaveLength(10);
    for (const dot of dots(container)) {
      expect(dot).toHaveAttribute("fill", colours.ink);
    }
  });

  it("draws the trend alone as a line, straight between weigh-ins, in the deep shade", () => {
    const weighins = daily(3).map((weighin, i) => ({
      ...weighin,
      weightTrend: [80, 82, 81][i]!,
    }));

    const { container } = render(
      <WeightGraph weighins={weighins} range="2 weeks" series={both} />,
    );

    const lines = curves(container).filter(
      (curve) => curve.getAttribute("stroke") !== "none",
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveAttribute("stroke", colours.spotWeighInsDeep);
    expect(lines[0]!.getAttribute("d")).toMatch(
      /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){2}$/,
    );
  });

  it("draws only the weigh-ins in its range", () => {
    const { container } = render(
      <WeightGraph weighins={daily(100)} range="2 weeks" series={both} />,
    );

    expect(dots(container)).toHaveLength(15);
  });

  it("draws smaller dots since 2019 than for a shorter range", () => {
    const radius = (range: "3 months" | "Since 2019") => {
      const { container } = render(
        <WeightGraph weighins={daily(3)} range={range} series={both} />,
      );
      return Number(dots(container)[0]!.getAttribute("r"));
    };

    expect(radius("Since 2019")).toBeLessThan(radius("3 months"));
  });

  it("leaves out the trend when it's off", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(3)}
        range="2 weeks"
        series={{ weighIns: true, trend: false }}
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
        range="2 weeks"
        series={{ weighIns: false, trend: true }}
      />,
    );

    expect(dots(container)).toHaveLength(0);
    expect(curves(container)).toHaveLength(1);
  });

  it("labels a short range with four days, evenly spread from first to last", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(13, new Date(2020, 1, 1, 8))}
        range="2 weeks"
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

  it("labels since 2019 with months and years", () => {
    const [first, last] = [daily(1), daily(1, new Date(2023, 0, 1, 8))];

    const { container } = render(
      <WeightGraph
        weighins={[...first, ...last]}
        range="Since 2019"
        series={both}
      />,
    );

    expect(labels(container, "xAxis")).toEqual([
      "Jan 2020",
      "Dec 2020",
      "Jan 2022",
      "Jan 2023",
    ]);
  });

  it("labels a single weigh-in's day once", () => {
    const { container } = render(
      <WeightGraph weighins={daily(1)} range="2 weeks" series={both} />,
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
          range="2 weeks"
          series={{ weighIns: true, trend: false }}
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

  it("rules only across, not down", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} range="2 weeks" series={both} />,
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
      <WeightGraph weighins={daily(3)} range="2 weeks" series={both} />,
    );

    expect(container.querySelector(".recharts-legend-wrapper")).toBeNull();
  });

  it("names a day's weigh-in and trend when reached by keyboard", async () => {
    const { container } = render(
      <WeightGraph weighins={daily(1)} range="2 weeks" series={both} />,
    );

    fireEvent.focus(container.querySelector(".recharts-surface")!);

    const tooltip = container.querySelector(".recharts-tooltip-wrapper");
    await waitFor(() => expect(tooltip).toHaveTextContent("Wed 1 Jan 2020"));
    expect(tooltip).toHaveTextContent("Weigh-in : 80 kg");
    expect(tooltip).toHaveTextContent("Trend : 81 kg");
  });

  it("says so when there are no weigh-ins", () => {
    const { getByText } = render(
      <WeightGraph weighins={[]} range="2 weeks" series={both} />,
    );

    expect(getByText("No data to display")).toBeInTheDocument();
  });
});
