import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeighIns from "./weigh-ins";
import { renderOnPhone } from "../test-support/phone";

const graph = vi.hoisted(() => vi.fn((_props: unknown) => null));
vi.mock("../visualisations/weight-graph", () => ({ default: graph }));

const weighins: CalculatedWeighin[] = [
  {
    weighinTime: "2026-12-22T08:02:00+0000",
    weight: 80.4,
    bodyFatPercentage: 21,
    weightTrend: 80.1,
  },
];

const pressed = (group: string) =>
  within(screen.getByRole("group", { name: group }))
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);

const drawn = () => graph.mock.lastCall![0];

describe("WeighIns", () => {
  beforeEach(() => graph.mockClear());

  it("starts with six weeks of weigh-ins and their trend", () => {
    render(<WeighIns weighins={weighins} />);

    expect(pressed("Date range")).toEqual(["6 weeks"]);
    expect(pressed("Series")).toEqual(["Weigh-ins", "Trend"]);
    expect(drawn()).toEqual({
      weighins,
      range: "6 weeks",
      series: { weighIns: true, trend: true },
    });
  });

  it.each(["2 weeks", "3 months", "Since 2019"])(
    "%s becomes the only range pressed, and the one drawn",
    async (range) => {
      render(<WeighIns weighins={weighins} />);

      await userEvent.click(screen.getByRole("button", { name: range }));

      expect(pressed("Date range")).toEqual([range]);
      expect(drawn()).toMatchObject({ range });
    },
  );

  it.each([
    ["Weigh-ins", "Trend", { weighIns: false, trend: true }],
    ["Trend", "Weigh-ins", { weighIns: true, trend: false }],
  ])(
    "%s switches off alone, and back on",
    async (name, otherName, withoutIt) => {
      render(<WeighIns weighins={weighins} />);
      const toggle = screen.getByRole("button", { name });

      await userEvent.click(toggle);
      expect(pressed("Series")).toEqual([otherName]);
      expect(drawn()).toMatchObject({ series: withoutIt });

      await userEvent.click(toggle);
      expect(pressed("Series")).toEqual(["Weigh-ins", "Trend"]);
      expect(drawn()).toMatchObject({
        series: { weighIns: true, trend: true },
      });
    },
  );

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
