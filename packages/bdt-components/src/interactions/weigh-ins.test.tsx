import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeighIns from "./weigh-ins";
import { asDomColour } from "../test-support/as-dom-colour";
import { renderOnPhone } from "../test-support/phone";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

vi.mock("recharts", async (importOriginal) => {
  const { withFixedSizeChart } =
    await import("../test-support/fixed-size-chart");
  return withFixedSizeChart(await importOriginal<typeof import("recharts")>());
});

const weighinOn = (day: string): CalculatedWeighin => ({
  weighinTime: `${day}T12:00:00+0000`,
  weight: 80.4,
  bodyFatPercentage: 21,
  weightTrend: 80.1,
});

const weighins = [
  "2019-11-03",
  "2026-10-01",
  "2026-10-02",
  "2026-11-20",
  "2026-12-20",
  "2026-12-21",
  "2026-12-22",
].map(weighinOn);

const pressed = (group: string) =>
  within(screen.getByRole("group", { name: group }))
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);

const dots = () => document.querySelectorAll(".recharts-dot").length;

const trendLines = () =>
  document.querySelectorAll('.recharts-line-curve[name="Trend"]').length;

describe("WeighIns", () => {
  it("starts with six weeks of weigh-ins and their trend", () => {
    render(<WeighIns weighins={weighins} />);

    expect(pressed("Date range")).toEqual(["6 weeks"]);
    expect(pressed("Series")).toEqual(["Weigh-ins", "Trend"]);
    expect(dots()).toBe(4);
    expect(trendLines()).toBe(1);
  });

  it.each([
    ["2 weeks", 3],
    ["3 months", 6],
    ["Since 2019", 7],
  ])(
    "%s becomes the only range pressed, and draws its %i weigh-ins",
    async (range, count) => {
      render(<WeighIns weighins={weighins} />);

      await userEvent.click(screen.getByRole("button", { name: range }));

      expect(pressed("Date range")).toEqual([range]);
      expect(dots()).toBe(count);
    },
  );

  it.each([
    ["Weigh-ins", "Trend", { dots: 0, trendLines: 1 }],
    ["Trend", "Weigh-ins", { dots: 4, trendLines: 0 }],
  ])("%s switches off alone, and back on", async (name, other, left) => {
    render(<WeighIns weighins={weighins} />);
    const toggle = screen.getByRole("button", { name });

    await userEvent.click(toggle);
    expect(pressed("Series")).toEqual([other]);
    expect({ dots: dots(), trendLines: trendLines() }).toEqual(left);

    await userEvent.click(toggle);
    expect(pressed("Series")).toEqual(["Weigh-ins", "Trend"]);
    expect({ dots: dots(), trendLines: trendLines() }).toEqual({
      dots: 4,
      trendLines: 1,
    });
  });

  it("underlines a pressed control in the deep shade, and no other", () => {
    render(<WeighIns weighins={weighins} />);
    const underline = (name: string) =>
      getComputedStyle(screen.getByRole("button", { name })).boxShadow;

    expect(underline("6 weeks")).toContain(
      asDomColour(colours.spotWeighInsDeep),
    );
    expect(underline("2 weeks")).toContain("none");
  });

  it("reaches and presses every control by keyboard", async () => {
    render(<WeighIns weighins={weighins} />);

    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(pressed("Date range")).toEqual(["2 weeks"]);

    for (const name of [
      "6 weeks",
      "3 months",
      "Since 2019",
      "Weigh-ins",
      "Trend",
    ]) {
      await userEvent.tab();
      expect(screen.getByRole("button", { name })).toHaveFocus();
    }
    await userEvent.keyboard(" ");
    expect(pressed("Series")).toEqual(["Weigh-ins"]);
  });

  it("has no other form controls, and no browser styling on its buttons", () => {
    const { container } = render(<WeighIns weighins={weighins} />);

    expect(container.querySelector("input, select, textarea")).toBeNull();
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveStyle({ borderStyle: "none", minHeight: "44px" });
      expect(button).toHaveAttribute("type", "button");
    }
  });

  it("sets the controls in a group closer together on a phone", () => {
    render(<WeighIns weighins={weighins} />);
    const phone = renderOnPhone(<WeighIns weighins={weighins} />);
    const group = { name: "Date range" };

    expect(screen.getByRole("group", group)).toHaveStyle({
      columnGap: "24px",
    });
    expect(phone.getByRole("group", group)).toHaveStyle({
      columnGap: "12px",
    });
  });
});
