import type { Weighin } from "@tdee/types/src/bdt";
import rollingAverages from "./rollingAverages";

const weighinAt = (weighinTime: string, weight: number): Weighin => ({
  weight,
  weighinTime,
  bodyFatPercentage: 20,
});

const averages = (weighins: Weighin[]) =>
  rollingAverages(weighins).map(({ rollingAverage }) =>
    Number(rollingAverage.toFixed(4)),
  );

test("starts at the first weight, and keeps the weigh-in's own fields", () => {
  const weighin = weighinAt("2021-12-22T08:02:00+0000", 80.4);

  expect(rollingAverages([weighin])).toEqual([
    { ...weighin, rollingAverage: 80.4 },
  ]);
});

test("moves a tenth of the way to each day's weight", () => {
  expect(
    averages([
      weighinAt("2021-12-21T08:00:00+0000", 80),
      weighinAt("2021-12-22T08:00:00+0000", 90),
      weighinAt("2021-12-23T08:00:00+0000", 71),
    ]),
  ).toEqual([80, 81, 80]);
});

test("moves further after a gap, as if each missed day had the new weight", () => {
  expect(
    averages([
      weighinAt("2021-12-21T08:00:00+0000", 80),
      weighinAt("2021-12-23T08:00:00+0000", 90),
      weighinAt("2022-12-23T08:00:00+0000", 70),
    ]),
  ).toEqual([80, 81.9, 70]);
});

test("barely moves for a second weigh-in minutes after the first", () => {
  expect(
    averages([
      weighinAt("2021-12-21T08:00:00+0000", 80),
      weighinAt("2021-12-21T08:10:00+0000", 90),
    ]),
  ).toEqual([80, 80.0073]);
});

test("keeps changes smaller than the scale can show", () => {
  expect(
    averages([
      weighinAt("2021-12-21T08:00:00+0000", 80),
      weighinAt("2021-12-22T08:00:00+0000", 80.1),
      weighinAt("2021-12-23T08:00:00+0000", 80.1),
    ]),
  ).toEqual([80, 80.01, 80.019]);
});

test("gives nothing for no weigh-ins", () => {
  expect(rollingAverages([])).toEqual([]);
});
