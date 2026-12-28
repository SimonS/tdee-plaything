import { fireEvent, render, waitFor } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeightGraph from "./weight-graph";
import { colours } from "../tokens/tokens";

vi.mock("recharts", async (importOriginal) => {
  const { withFixedSizeChart } =
    await import("../test-support/fixed-size-chart");
  return withFixedSizeChart(await importOriginal<typeof import("recharts")>());
});

const daily = (count: number, from = new Date(Date.UTC(2020, 0, 1, 8))) =>
  Array.from({ length: count }, (_, i): CalculatedWeighin => {
    const day = new Date(from);
    day.setUTCDate(day.getUTCDate() + i);
    return {
      weighinTime: day.toISOString(),
      weight: 80 + (i % 3),
      bodyFatPercentage: 25,
      rollingAverage: 81,
    };
  });

const both = { weighIns: true, rollingAverage: true, bodyFat: false };

const dots = (container: HTMLElement) =>
  Array.from(container.querySelectorAll(".recharts-dot"));

const curves = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("path.recharts-line-curve"));

const onDays = (...days: number[]) =>
  days.map((day) => daily(1, new Date(Date.UTC(2020, 0, 1 + day, 8)))[0]!);

const pieces = (container: HTMLElement) =>
  curves(container)
    .filter((curve) => curve.getAttribute("stroke") !== "none")
    .map((curve) => curve.getAttribute("d")!.match(/M/g)!.length);

const labels = (container: HTMLElement, axis: "xAxis" | "yAxis") =>
  Array.from(
    container.querySelectorAll(
      `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`,
    ),
  ).map((tick) => tick.textContent);

describe("WeightGraph", () => {
  it("draws a dot in ink for each weigh-in, and none for the average", () => {
    const { container } = render(
      <WeightGraph weighins={daily(10)} series={both} />,
    );

    expect(dots(container)).toHaveLength(10);
    for (const dot of dots(container)) {
      expect(dot).toHaveAttribute("fill", colours.ink);
    }
  });

  it("draws the average alone as a line, curved without overshooting, in the deep shade", () => {
    const weighins = daily(3).map((weighin, i) => ({
      ...weighin,
      rollingAverage: [80, 82, 81][i]!,
    }));

    const { container } = render(
      <WeightGraph weighins={weighins} series={both} />,
    );

    const lines = curves(container).filter(
      (curve) => curve.getAttribute("stroke") !== "none",
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveAttribute("stroke", colours.spotWeighInsDeep);
    const curve = lines[0]!.getAttribute("d")!;
    expect(curve).toMatch(/^M[\d.,]+C[\d.,]+C[\d.,]+$/);
  });

  it.each([
    [150, 3.5],
    [151, 1.5],
  ])("draws %i weigh-ins as dots of radius %d", (count, radius) => {
    const { container } = render(
      <WeightGraph weighins={daily(count)} series={both} />,
    );

    expect(dots(container)[0]).toHaveAttribute("r", String(radius));
  });

  it.each([
    ["rollingAverage", "joins", [0, 1, 31, 32], 1],
    ["rollingAverage", "breaks", [0, 1, 32, 33], 2],
    ["bodyFat", "joins", [0, 1, 31, 32], 1],
    ["bodyFat", "breaks", [0, 1, 32, 33], 2],
  ])(
    "draws the %s line so that it %s for weigh-ins on days %j",
    (line, _, days, expected) => {
      const { container } = render(
        <WeightGraph
          weighins={onDays(...days)}
          series={{
            weighIns: true,
            rollingAverage: line === "rollingAverage",
            bodyFat: line === "bodyFat",
          }}
        />,
      );

      expect(pieces(container)).toEqual([expected]);
      expect(dots(container)).toHaveLength(4);
    },
  );

  it.each([
    ["rollingAverage", colours.spotWeighInsDeep],
    ["bodyFat", colours.muted],
  ])(
    "marks a %s reading that has no neighbour within 30 days, and no other",
    (line, colour) => {
      const loneMarks = (...days: number[]) => {
        const { container } = render(
          <WeightGraph
            weighins={onDays(...days)}
            series={{
              weighIns: false,
              rollingAverage: line === "rollingAverage",
              bodyFat: line === "bodyFat",
            }}
          />,
        );
        return Array.from(container.querySelectorAll("circle")).map((mark) =>
          mark.getAttribute("fill"),
        );
      };

      expect(loneMarks(0, 1, 100, 200, 201)).toEqual([colour]);
      expect(loneMarks(0, 100, 200)).toEqual([colour, colour, colour]);
      expect(loneMarks(0)).toEqual([colour]);
      expect(loneMarks(0, 30)).toEqual([]);
    },
  );

  it.each([
    [150, "Wed 1 Jan 2020"],
    [260, "Fri 10 Apr 2020"],
  ])(
    "names the nearest weigh-in when hovering %ipx across, in a gap",
    async (clientX, day) => {
      const { container } = render(
        <WeightGraph weighins={onDays(0, 100)} series={both} />,
      );

      fireEvent.mouseMove(container.querySelector(".recharts-wrapper")!, {
        clientX,
        clientY: 100,
      });

      const tooltip = container.querySelector(".recharts-tooltip-wrapper");
      await waitFor(() => expect(tooltip).toHaveTextContent(day));
      expect(tooltip).toHaveTextContent("Weigh-in 80.0 kg");
    },
  );

  it("leaves out the average when it's off", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(3)}
        series={{ ...both, rollingAverage: false }}
      />,
    );

    expect(dots(container)).toHaveLength(3);
    expect(curves(container).map((c) => c.getAttribute("stroke"))).toEqual([
      "none",
    ]);
  });

  it("leaves out the weigh-ins when they're off", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} series={{ ...both, weighIns: false }} />,
    );

    expect(dots(container)).toHaveLength(0);
    expect(curves(container)).toHaveLength(1);
  });

  it("labels a short range with four days, evenly spread from first to last", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(13, new Date(Date.UTC(2020, 1, 1, 8)))}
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
    [184, ["1 Jan", "2 Mar", "3 May", "3 Jul"]],
    [185, ["Jan 2020", "Mar 2020", "May 2020", "Jul 2020"]],
    [366, ["Jan 2020", "May 2020", "Sep 2020", "Jan 2021"]],
  ])("labels a span of %i days with %j", (days, expected) => {
    const [first] = daily(1);
    const [last] = daily(1, new Date(Date.UTC(2020, 0, 1 + days, 8)));

    const { container } = render(
      <WeightGraph weighins={[first!, last!]} series={both} />,
    );

    expect(labels(container, "xAxis")).toEqual(expected);
  });

  it("labels late weigh-ins in summer with the day they were written", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(2, new Date("2026-07-20T23:30:00Z"))}
        series={both}
      />,
    );

    expect(labels(container, "xAxis")).toEqual(["20 Jul", "21 Jul"]);
  });

  it("labels each day once when the weigh-ins cover only two", () => {
    const { container } = render(
      <WeightGraph weighins={daily(2)} series={both} />,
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
        series={{ weighIns: false, rollingAverage: false, bodyFat: true }}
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

  it.each([
    { shown: ["weighIns"], plot: [44, 368], percentages: "nowhere" },
    { shown: ["bodyFat"], plot: [44, 368], percentages: "left" },
    { shown: ["weighIns", "bodyFat"], plot: [44, 356], percentages: "right" },
    {
      shown: ["rollingAverage", "bodyFat"],
      plot: [44, 356],
      percentages: "right",
    },
  ])(
    "plots $shown across $plot, with percentages $percentages",
    ({ shown, plot: [start, end], percentages }) => {
      const { container } = render(
        <WeightGraph
          weighins={daily(3)}
          series={{
            weighIns: shown.includes("weighIns"),
            rollingAverage: shown.includes("rollingAverage"),
            bodyFat: shown.includes("bodyFat"),
          }}
        />,
      );

      const rule = container.querySelector(
        ".recharts-cartesian-grid-horizontal line",
      )!;
      expect(Number(rule.getAttribute("x1"))).toBe(start);
      expect(Number(rule.getAttribute("x2"))).toBe(end);
      const percentage = Array.from(
        container.querySelectorAll(".recharts-yAxis-tick-labels text"),
      ).find((label) => label.textContent.endsWith("%"));
      const side = !percentage
        ? "nowhere"
        : Number(percentage.getAttribute("x")) < start!
          ? "left"
          : "right";
      expect(side).toBe(percentages);
    },
  );

  it("keeps the dates when every series is off", () => {
    const { container } = render(
      <WeightGraph
        weighins={daily(2)}
        series={{ weighIns: false, rollingAverage: false, bodyFat: false }}
      />,
    );

    expect(labels(container, "xAxis")).toEqual(["1 Jan", "2 Jan"]);
    expect(curves(container)).toHaveLength(0);
  });

  it("has no percentage axis without body fat", () => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} series={both} />,
    );

    expect(labels(container, "yAxis").join()).not.toContain("%");
  });

  it("labels a single weigh-in's day once", () => {
    const { container } = render(
      <WeightGraph weighins={daily(1)} series={both} />,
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
          series={{ ...both, rollingAverage: false }}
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
    { weighIns: true, rollingAverage: false, bodyFat: false },
    { weighIns: false, rollingAverage: true, bodyFat: false },
    { weighIns: false, rollingAverage: false, bodyFat: true },
  ])("rules a line at every label for %j", (series) => {
    const { container } = render(
      <WeightGraph weighins={daily(3)} series={series} />,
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
      <WeightGraph weighins={daily(3)} series={both} />,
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
      <WeightGraph weighins={daily(3)} series={both} />,
    );

    expect(container.querySelector(".recharts-legend-wrapper")).toBeNull();
  });

  it("names a day's weigh-in and average when reached by keyboard", async () => {
    const { container } = render(
      <WeightGraph
        weighins={[
          {
            weighinTime: "2026-07-21T23:30:00+0000",
            weight: 80,
            bodyFatPercentage: 25,
            rollingAverage: 81.2345,
          },
        ]}
        series={{ ...both, bodyFat: true }}
      />,
    );

    fireEvent.focus(container.querySelector(".recharts-surface")!);

    const tooltip = container.querySelector(".recharts-tooltip-wrapper");
    await waitFor(() => expect(tooltip).toHaveTextContent("Tue 21 Jul 2026"));
    expect(tooltip).toHaveTextContent("Weigh-in 80.0 kg");
    expect(tooltip).toHaveTextContent("Rolling average 81.2 kg");
    expect(tooltip).toHaveTextContent("Body fat 25.0%");
  });

  it("says so when there are no weigh-ins", () => {
    const { getByText } = render(<WeightGraph weighins={[]} series={both} />);

    expect(getByText("No data to display")).toBeInTheDocument();
  });
});
