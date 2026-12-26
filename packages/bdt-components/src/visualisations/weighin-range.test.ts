import { type WeighinRange, ranges, weighinsInRange } from "./weighin-range";

const at = (weighinTime: string) => ({ weighinTime });

const iso = (
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0,
) => new Date(Date.UTC(year, month - 1, day, hours, minutes)).toISOString();

const latest = at(iso(2026, 12, 22, 8, 2));

describe("weighinsInRange", () => {
  it.each<[WeighinRange, [number, number, number]]>([
    ["1 week", [2026, 12, 15]],
    ["1 month", [2026, 11, 22]],
    ["3 months", [2026, 9, 22]],
    ["6 months", [2026, 6, 22]],
    ["1 year", [2025, 12, 22]],
    ["YTD", [2026, 1, 1]],
  ])("%s runs from the start of its first day", (range, [year, month, day]) => {
    const dayBefore = at(iso(year, month, day - 1, 23, 59));
    const firstMoment = at(iso(year, month, day));

    expect(weighinsInRange(range, [dayBefore, firstMoment, latest])).toEqual([
      firstMoment,
      latest,
    ]);
  });

  it.each(["America/Los_Angeles", "Pacific/Auckland"])(
    "picks the same weigh-ins for a reader in %s",
    (zone) => {
      vi.stubEnv("TZ", zone);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      const dayBefore = at(iso(2026, 12, 14, 23, 59));
      const firstMoment = at(iso(2026, 12, 15));

      expect(
        weighinsInRange("1 week", [dayBefore, firstMoment, latest]),
      ).toEqual([firstMoment, latest]);
    },
  );

  it("Max keeps every weigh-in", () => {
    const first = at(iso(2019, 11, 3, 7));

    expect(weighinsInRange("Max", [first, latest])).toEqual([first, latest]);
  });

  it("starts on the last day of a month too short for the latest's day", () => {
    const weighins = [
      at(iso(2027, 2, 27, 12)),
      at(iso(2027, 2, 28)),
      at(iso(2027, 3, 31, 8)),
    ];

    expect(weighinsInRange("1 month", weighins)).toEqual(weighins.slice(1));
  });

  it.each(ranges)("%s of no weigh-ins is empty", (range) => {
    expect(weighinsInRange(range, [])).toEqual([]);
  });

  it("offers the ranges in order", () => {
    expect(ranges).toEqual([
      "1 week",
      "1 month",
      "3 months",
      "6 months",
      "1 year",
      "YTD",
      "Max",
    ]);
  });
});
