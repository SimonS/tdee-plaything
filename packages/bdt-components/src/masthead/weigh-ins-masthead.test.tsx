import { render, screen } from "@testing-library/react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { WeighInsMasthead } from "./weigh-ins-masthead";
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
  weighin("2026-12-10T08:02:00+0000", 81, 83),
  weighin("2026-12-22T00:02:00+0000", 80.42, 80),
];

const figureFor = (term: string) =>
  screen.getByText(term).closest("div")!.querySelector("dd");

describe("WeighInsMasthead", () => {
  it("titles the page", () => {
    render(<WeighInsMasthead range="1 month" weighins={losing} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Weigh ins",
    );
  });

  it("shows the latest weight, and the range's average weight", () => {
    render(<WeighInsMasthead range="1 month" weighins={losing} />);

    expect(figureFor("Latest · Tue 22 Dec 2026")).toHaveTextContent(
      /^80\.4 kg$/,
    );
    expect(figureFor("Average · 1 month")).toHaveTextContent(/^81\.8 kg$/);
  });

  it.each([
    ["falls", 85, 80, "-5.0 kg"],
    ["rises", 80, 81.2, "+1.2 kg"],
    ["stays put", 80, 80, "0.0 kg"],
    ["barely falls", 80, 79.96, "0.0 kg"],
  ])(
    "shows how far the rolling average moved when it %s",
    (_, start, end, expected) => {
      render(
        <WeighInsMasthead
          range="YTD"
          weighins={[
            weighin("2026-01-01T08:02:00+0000", 90, start),
            weighin("2026-12-22T08:02:00+0000", 70, end),
          ]}
        />,
      );

      expect(figureFor("Trend · YTD")!.textContent).toBe(expected);
    },
  );

  it.each(["America/Los_Angeles", "Pacific/Auckland"])(
    "dates the latest weigh-in as it was written for a reader in %s",
    async (zone) => {
      vi.stubEnv("TZ", zone);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      vi.resetModules();
      const { WeighInsMasthead: Masthead } =
        await import("./weigh-ins-masthead");

      render(<Masthead range="1 month" weighins={losing} />);

      expect(screen.getByText("Latest · Tue 22 Dec 2026")).toBeInTheDocument();
    },
  );

  it("dates a late weigh-in in summer as it was written", () => {
    render(
      <WeighInsMasthead
        range="1 month"
        weighins={[weighin("2026-07-21T23:30:00+0000", 80, 80)]}
      />,
    );

    expect(screen.getByText("Latest · Tue 21 Jul 2026")).toBeInTheDocument();
  });

  it("shows the range's lowest and highest recorded weights, each with its date", () => {
    render(
      <WeighInsMasthead
        range="3 months"
        weighins={[
          weighin("2024-01-05T08:02:00+0000", 72, 60),
          weighin("2024-01-12T08:02:00+0000", 74.28, 60),
          weighin("2024-03-05T08:02:00+0000", 70.14, 60),
          weighin("2024-03-06T08:02:00+0000", 71, 60),
        ]}
      />,
    );

    expect(figureFor("Lowest · 5 Mar 2024")).toHaveTextContent(/^70\.1 kg$/);
    expect(figureFor("Highest · 12 Jan 2024")).toHaveTextContent(/^74\.3 kg$/);
  });

  it.each([
    ["equal weights by the most recent", [70, 74, 70, 74, 72], 3, 4],
    ["weights that only round to the same figure apart", [70.11, 70.14], 1, 2],
    ["a single weigh-in as both", [72], 1, 1],
  ])("dates %s", (_, weights, lowest, highest) => {
    render(
      <WeighInsMasthead
        range="1 week"
        weighins={weights.map((weight, i) =>
          weighin(`2024-01-0${i + 1}T08:02:00+0000`, weight, 60),
        )}
      />,
    );

    expect(screen.getByText(`Lowest · ${lowest} Jan 2024`)).toBeInTheDocument();
    expect(
      screen.getByText(`Highest · ${highest} Jan 2024`),
    ).toBeInTheDocument();
  });

  it("breaks a label only after its dot", () => {
    render(<WeighInsMasthead range="1 month" weighins={losing} />);

    const breakable = screen
      .getAllByRole("term")
      .map((term) => term.textContent.split(" "));
    expect(breakable.map((words) => words.length)).toEqual([3, 3, 3, 3, 3]);
  });

  it("sets the block on the weigh-ins spot, in that spot's text colour", () => {
    render(<WeighInsMasthead range="1 month" weighins={losing} />);

    expect(screen.getByText("Trend · 1 month").closest("dl")).toHaveStyle({
      backgroundColor: colours.spotWeighIns,
      color: colours.spotWeighInsOn,
    });
  });

  it("reads the whole block out when its figures change", () => {
    render(<WeighInsMasthead range="1 month" weighins={losing} />);

    const block = screen.getByText("Trend · 1 month").closest("dl");
    expect(block).toHaveAttribute("aria-live", "polite");
    expect(block).toHaveAttribute("aria-atomic", "true");
  });

  it("leaves the block out when there are no weigh-ins", () => {
    render(<WeighInsMasthead range="1 month" weighins={[]} />);

    expect(screen.queryByText(/Trend/)).toBeNull();
  });
});
