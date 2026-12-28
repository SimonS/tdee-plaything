import { render, screen } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { WeightExtremes } from "./weight-extremes";

const weighin = (day: string, weight: number): CalculatedWeighin => ({
  weighinTime: `${day}T08:02:00+0000`,
  weight,
  bodyFatPercentage: 21,
  rollingAverage: 60,
});

const shown = () => {
  const terms = screen.getAllByRole("term");
  const definitions = screen.getAllByRole("definition");
  return terms.map(
    (term, i) => `${term.textContent} ${definitions[i]!.textContent}`,
  );
};

describe("WeightExtremes", () => {
  it("shows the lowest and highest recorded weights, each with its date", () => {
    render(
      <WeightExtremes
        weighins={[
          weighin("2024-01-05", 72),
          weighin("2024-01-12", 74.28),
          weighin("2024-03-05", 70.14),
          weighin("2024-03-06", 71),
        ]}
      />,
    );

    expect(shown()).toEqual([
      "Lowest 70.1 kg · Tue 5 Mar 2024",
      "Highest 74.3 kg · Fri 12 Jan 2024",
    ]);
  });

  it("dates a tie by its most recent weigh-in", () => {
    render(
      <WeightExtremes
        weighins={[
          weighin("2024-01-01", 70),
          weighin("2024-01-02", 74),
          weighin("2024-01-03", 70),
          weighin("2024-01-04", 74),
          weighin("2024-01-05", 72),
        ]}
      />,
    );

    expect(shown()).toEqual([
      "Lowest 70.0 kg · Wed 3 Jan 2024",
      "Highest 74.0 kg · Thu 4 Jan 2024",
    ]);
  });

  it("goes by the recorded weights when they round to the same figure", () => {
    render(
      <WeightExtremes
        weighins={[weighin("2024-01-01", 70.11), weighin("2024-01-02", 70.14)]}
      />,
    );

    expect(shown()).toEqual([
      "Lowest 70.1 kg · Mon 1 Jan 2024",
      "Highest 70.1 kg · Tue 2 Jan 2024",
    ]);
  });

  it("gives a single weigh-in as both", () => {
    render(<WeightExtremes weighins={[weighin("2024-01-05", 72)]} />);

    expect(shown()).toEqual([
      "Lowest 72.0 kg · Fri 5 Jan 2024",
      "Highest 72.0 kg · Fri 5 Jan 2024",
    ]);
  });

  it("dates a late weigh-in in summer as it was written", () => {
    render(
      <WeightExtremes
        weighins={[
          { ...weighin("2026-07-21", 72), weighinTime: "2026-07-21T23:30:00Z" },
        ]}
      />,
    );

    expect(shown()[0]).toBe("Lowest 72.0 kg · Tue 21 Jul 2026");
  });

  it("shows nothing without weigh-ins", () => {
    const { container } = render(<WeightExtremes weighins={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
