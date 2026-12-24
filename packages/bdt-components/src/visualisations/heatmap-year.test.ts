import { daysOfYear, stepFor, totalOf, weeksOf } from "./heatmap-year";

const count = (day: string, value: number) => ({ day, value });

describe("stepFor", () => {
  const steps = [
    { from: 0, desktop: 3, phone: 2 },
    { from: 1, desktop: 7, phone: 4 },
    { from: 4, desktop: 14, phone: 9 },
  ];

  it.each([
    [0, 3],
    [1, 7],
    [3, 7],
    [4, 14],
    [50, 14],
  ])("gives a count of %i the %ipx desktop mark", (value, desktop) => {
    expect(stepFor(steps, value).desktop).toBe(desktop);
  });
});

describe("daysOfYear", () => {
  it("covers every day of a common year", () => {
    const days = daysOfYear(2025, []);

    expect(days).toHaveLength(365);
    expect(days[0]?.date).toBe("2025-01-01");
    expect(days.at(-1)?.date).toBe("2025-12-31");
  });

  it("covers every day of a leap year", () => {
    const days = daysOfYear(2024, []);

    expect(days).toHaveLength(366);
    expect(days[59]?.date).toBe("2024-02-29");
  });

  it("counts the days in the data and gives the rest zero", () => {
    const days = daysOfYear(2025, [
      count("2024-01-02", 5),
      count("2025-01-02", 3),
    ]);

    expect(days.slice(0, 3).map((day) => day.count)).toEqual([0, 3, 0]);
  });

  it("places a day by month and day of the month", () => {
    expect(daysOfYear(2025, [])[70]).toMatchObject({
      date: "2025-03-12",
      month: 3,
      dayOfMonth: 12,
    });
  });

  it("starts a new week each Monday, the first week being the one holding 1 January", () => {
    const days = daysOfYear(2025, []);

    expect(
      days.slice(0, 6).map(({ week, weekday }) => [week, weekday]),
    ).toEqual([
      [1, 3],
      [1, 4],
      [1, 5],
      [1, 6],
      [1, 7],
      [2, 1],
    ]);
    expect(days.at(-1)).toMatchObject({ week: 53, weekday: 3 });
  });

  it("fills the first week when the year starts on a Monday", () => {
    const days = daysOfYear(2024, []);

    expect(days[0]).toMatchObject({ week: 1, weekday: 1 });
    expect(days[6]).toMatchObject({ week: 1, weekday: 7 });
    expect(days[7]).toMatchObject({ week: 2, weekday: 1 });
  });
});

describe("weeksOf", () => {
  it("splits a year into its weeks", () => {
    const weeks = weeksOf(
      daysOfYear(2025, [
        count("2025-01-05", 1),
        count("2025-01-06", 2),
        count("2025-01-12", 3),
        count("2025-12-31", 4),
      ]),
    );

    expect(weeks).toHaveLength(53);
    expect(weeks.slice(0, 3).map(totalOf)).toEqual([1, 5, 0]);
    expect(weeks[1]?.map(({ date }) => date)).toEqual([
      "2025-01-06",
      "2025-01-07",
      "2025-01-08",
      "2025-01-09",
      "2025-01-10",
      "2025-01-11",
      "2025-01-12",
    ]);
    expect(totalOf(weeks[52]!)).toBe(4);
  });
});
