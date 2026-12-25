import { render, screen } from "@testing-library/react";
import { WeighInsMasthead } from "./weigh-ins-masthead";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const latest = {
  weighinTime: "2026-12-22T08:02:00+0000",
  weight: 80.42,
  bodyFatPercentage: 21,
  averageWeight: 81,
};

const figureFor = (term: string) =>
  screen.getByText(term).closest("div")!.querySelector("dd");

describe("WeighInsMasthead", () => {
  it("titles the page", () => {
    render(<WeighInsMasthead latest={latest} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Weigh ins",
    );
  });

  it("shows the latest weight and average to one decimal place, with their day", () => {
    render(<WeighInsMasthead latest={latest} />);

    expect(figureFor("Weight")).toHaveTextContent(/^80\.4 kg$/);
    expect(figureFor("Average")).toHaveTextContent(/^81\.0 kg$/);
    expect(screen.getByText("Tue 22 Dec 2026")).toBeInTheDocument();
  });

  it("sets the block on the weigh-ins spot, in that spot's text colour", () => {
    render(<WeighInsMasthead latest={latest} />);

    expect(
      screen.getByText("Average").closest("dl")!.parentElement,
    ).toHaveStyle({
      backgroundColor: colours.spotWeighIns,
      color: colours.spotWeighInsOn,
    });
  });

  it("leaves the block out when there are no weigh-ins", () => {
    render(<WeighInsMasthead />);

    expect(screen.queryByText("Average")).toBeNull();
  });
});
