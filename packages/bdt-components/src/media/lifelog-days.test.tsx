import { render, screen, within } from "@testing-library/react";
import type { Day, LifelogItem } from "@tdee/types/src/bdt";
import { LifelogDays } from "./lifelog-days";

const weighinOf = (day: string, weight: number): LifelogItem => ({
  day,
  kind: "weighin",
  entry: {
    weighinTime: `${day}T08:00:00+0000`,
    weight,
    bodyFatPercentage: 20,
  },
});

const days: Day<LifelogItem>[] = [
  {
    day: "2026-12-13",
    entries: [weighinOf("2026-12-13", 81), weighinOf("2026-12-13", 82)],
  },
  { day: "2026-12-02", entries: [weighinOf("2026-12-02", 83)] },
];

describe("LifelogDays", () => {
  it("heads each day once, with its weekday, day, month and year", () => {
    render(<LifelogDays days={days} />);

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Sun 13 Dec 2026", "Wed 2 Dec 2026"]);
  });

  it("gives each day's date in machine-readable form", () => {
    render(<LifelogDays days={days} />);

    expect(
      screen.getAllByRole("time").map((time) => time.getAttribute("datetime")),
    ).toEqual(["2026-12-13", "2026-12-02"]);
  });

  it("puts each day's entries under its heading, in order", () => {
    render(<LifelogDays days={days} />);

    expect(
      screen.getAllByRole("region").map((day) =>
        within(day)
          .getAllByRole("heading", { level: 3 })
          .map((title) => title.textContent),
      ),
    ).toEqual([
      ["Weighed in at 81 kg", "Weighed in at 82 kg"],
      ["Weighed in at 83 kg"],
    ]);
  });

  it("names each day's region by its heading", () => {
    render(<LifelogDays days={days} />);

    expect(
      screen.getByRole("region", { name: "Wed 2 Dec 2026" }),
    ).toHaveTextContent("Weighed in at 83 kg");
  });
});
