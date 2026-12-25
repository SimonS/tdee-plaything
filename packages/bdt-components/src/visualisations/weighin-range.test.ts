import { ranges, weighinsInRange } from "./weighin-range";

const at = (weighinTime: string) => ({ weighinTime });

const localIso = (
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0,
) => new Date(year, month - 1, day, hours, minutes).toISOString();

const latest = at(localIso(2026, 12, 22, 8, 2));

describe("weighinsInRange", () => {
  it.each([
    ["2 weeks", [2026, 12, 8]],
    ["6 weeks", [2026, 11, 10]],
    ["3 months", [2026, 9, 22]],
  ] as const)(
    "%s starts with the day that long before the latest weigh-in",
    (range, [year, month, day]) => {
      const dayBefore = at(localIso(year, month, day - 1, 23, 59));
      const firstMoment = at(localIso(year, month, day));

      expect(weighinsInRange(range, [dayBefore, firstMoment, latest])).toEqual([
        firstMoment,
        latest,
      ]);
    },
  );

  it("Since 2019 keeps every weigh-in", () => {
    const first = at(localIso(2019, 11, 3, 7));

    expect(weighinsInRange("Since 2019", [first, latest])).toEqual([
      first,
      latest,
    ]);
  });

  it.each(ranges)("%s of no weigh-ins is empty", (range) => {
    expect(weighinsInRange(range, [])).toEqual([]);
  });

  it("offers the ranges shortest first", () => {
    expect(ranges).toEqual(["2 weeks", "6 weeks", "3 months", "Since 2019"]);
  });
});
