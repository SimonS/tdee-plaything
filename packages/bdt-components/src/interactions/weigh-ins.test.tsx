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
  averageWeight: 80.1,
});

const weighins = [
  "2019-11-03",
  "2025-05-05",
  "2025-05-06",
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

const lines = () =>
  Array.from(
    document.querySelectorAll('.recharts-line-curve:not([stroke="none"])'),
  ).map((line) => line.getAttribute("name"));

describe("WeighIns", () => {
  it("starts with three months of weigh-ins and their average", () => {
    render(<WeighIns weighins={weighins} />);

    expect(pressed("Date range")).toEqual(["3 months"]);
    expect(pressed("Series")).toEqual(["Weigh-ins", "Average"]);
    expect(dots()).toBe(6);
    expect(lines()).toEqual(["Average"]);
  });

  it.each([
    ["1 week", 3],
    ["1 month", 3],
    ["6 months", 6],
    ["This year", 6],
    ["Last year", 2],
    ["Max", 9],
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
    ["Weigh-ins", ["Average"], { dots: 0, lines: ["Average"] }],
    ["Average", ["Weigh-ins"], { dots: 6, lines: [] }],
    [
      "Body fat",
      ["Weigh-ins", "Average", "Body fat"],
      { dots: 6, lines: ["Average", "Body fat"] },
    ],
  ])("%s switches alone, and back", async (name, nowPressed, nowDrawn) => {
    render(<WeighIns weighins={weighins} />);
    const toggle = screen.getByRole("button", { name });

    await userEvent.click(toggle);
    expect(pressed("Series")).toEqual(nowPressed);
    expect({ dots: dots(), lines: lines().sort() }).toEqual(nowDrawn);

    await userEvent.click(toggle);
    expect(pressed("Series")).toEqual(["Weigh-ins", "Average"]);
    expect({ dots: dots(), lines: lines() }).toEqual({
      dots: 6,
      lines: ["Average"],
    });
  });

  it("underlines a pressed control in the deep shade, and no other", () => {
    render(<WeighIns weighins={weighins} />);
    const underline = (name: string) =>
      getComputedStyle(screen.getByRole("button", { name })).boxShadow;

    expect(underline("3 months")).toContain(
      asDomColour(colours.spotWeighInsDeep),
    );
    expect(underline("1 week")).toContain("none");
  });

  it("reaches and presses every control by keyboard", async () => {
    render(<WeighIns weighins={weighins} />);

    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(pressed("Date range")).toEqual(["1 week"]);

    for (const name of [
      "1 month",
      "3 months",
      "6 months",
      "This year",
      "Last year",
      "Max",
      "Weigh-ins",
      "Average",
      "Body fat",
    ]) {
      await userEvent.tab();
      expect(screen.getByRole("button", { name })).toHaveFocus();
    }
    await userEvent.keyboard(" ");
    expect(pressed("Series")).toEqual(["Weigh-ins", "Average", "Body fat"]);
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
