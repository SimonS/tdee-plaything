import { render, screen } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { WeighInsMasthead } from "./weigh-ins-masthead";
import { renderOnPhone } from "../test-support/phone";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const weighin = (
  weighinTime: string,
  weight: number,
  rollingAverage: number,
): CalculatedWeighin => ({
  weighinTime,
  weight,
  rollingAverage,
  bodyFatPercentage: 21,
});

const losing = [
  weighin("2026-12-01T08:02:00+0000", 84, 85),
  weighin("2026-12-05T08:02:00+0000", 86.04, 84),
  weighin("2026-12-10T08:02:00+0000", 79.26, 83),
  weighin("2026-12-22T00:02:00+0000", 80.42, 80),
];

const figureFor = (term: string) =>
  screen.getByText(term).closest("div")!.querySelector("dd");

const slopeOf = (term: string) => {
  const line = screen.getByText(term).querySelector("polyline")!;
  const heights = line
    .getAttribute("points")!
    .split(" ")
    .map((point) => Number(point.split(",")[1]));
  const drop = heights.at(-1)! - heights[0]!;
  if (drop > 0) return "down";
  if (drop < 0) return "up";
  return drop === 0 ? "level" : "missing";
};

describe("WeighInsMasthead", () => {
  it("titles the page", () => {
    render(<WeighInsMasthead weighins={losing} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Weigh ins",
    );
  });

  it("shows the latest, average, lowest and highest recorded weights", () => {
    render(<WeighInsMasthead weighins={losing} />);

    expect(figureFor("Latest")).toHaveTextContent(/^80\.4 kg$/);
    expect(figureFor("Average")).toHaveTextContent(/^82\.4 kg$/);
    expect(figureFor("Lowest")).toHaveTextContent(/^79\.3 kg$/);
    expect(figureFor("Highest")).toHaveTextContent(/^86\.0 kg$/);
  });

  it("gives a single weigh-in as every weight, with a level trend", () => {
    render(
      <WeighInsMasthead
        weighins={[weighin("2026-12-01T08:02:00+0000", 72, 73)]}
      />,
    );

    expect(
      screen.getAllByRole("definition").map(({ textContent }) => textContent),
    ).toEqual(["72.0 kg", "72.0 kg", "0.0 kg", "72.0 kg", "72.0 kg"]);
    expect(slopeOf("Trend")).toBe("level");
  });

  it.each([
    ["falls", 85, 80, "-5.0 kg", "down"],
    ["rises", 80, 81.2, "+1.2 kg", "up"],
    ["stays put", 80, 80, "0.0 kg", "level"],
    ["barely falls", 80, 79.96, "0.0 kg", "level"],
  ])(
    "shows how far the rolling average moved when it %s",
    (_, start, end, expected, slope) => {
      render(
        <WeighInsMasthead
          weighins={[
            weighin("2026-01-01T08:02:00+0000", 90, start),
            weighin("2026-12-22T08:02:00+0000", 70, end),
          ]}
        />,
      );

      expect(figureFor("Trend")!.textContent).toBe(expected);
      expect(slopeOf("Trend")).toBe(slope);
    },
  );

  it("heads each figure with its own icon, which screen readers skip", () => {
    render(<WeighInsMasthead weighins={losing} />);

    const headings = screen.getAllByRole("term");
    const icons = headings.map((heading) => heading.querySelector("svg"));
    expect(headings.map(({ textContent }) => textContent)).toEqual([
      "Latest",
      "Average",
      "Trend",
      "Lowest",
      "Highest",
    ]);
    for (const icon of icons) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
    expect(new Set(icons.map((icon) => icon!.innerHTML)).size).toBe(5);
  });

  it("has a set width, but fills a phone's", () => {
    const width = (screenWidth: number) => {
      const page = renderOnPhone(
        <WeighInsMasthead weighins={losing} />,
        screenWidth,
      );
      return getComputedStyle(page.getByText("Trend").closest("dl")!).width;
    };

    expect(width(600)).toBe("496px");
    expect(width(599)).toBe("auto");
  });

  it("sets its columns closer together on the narrowest phones", () => {
    const columnGap = (screenWidth: number) => {
      const page = renderOnPhone(
        <WeighInsMasthead weighins={losing} />,
        screenWidth,
      );
      return getComputedStyle(page.getByText("Trend").closest("dl")!).columnGap;
    };

    expect(columnGap(353)).toBe("8px");
    expect(columnGap(354)).not.toBe("8px");
  });

  it("sets the block on the weigh-ins spot, in that spot's text colour", () => {
    render(<WeighInsMasthead weighins={losing} />);

    expect(screen.getByText("Trend").closest("dl")).toHaveStyle({
      backgroundColor: colours.spotWeighIns,
      color: colours.spotWeighInsOn,
    });
  });

  it("reads the whole block out when its figures change", () => {
    render(<WeighInsMasthead weighins={losing} />);

    const block = screen.getByText("Trend").closest("dl");
    expect(block).toHaveAttribute("aria-live", "polite");
    expect(block).toHaveAttribute("aria-atomic", "true");
  });

  it("leaves the block out when there are no weigh-ins", () => {
    render(<WeighInsMasthead weighins={[]} />);

    expect(screen.queryByText(/Trend/)).toBeNull();
  });
});
