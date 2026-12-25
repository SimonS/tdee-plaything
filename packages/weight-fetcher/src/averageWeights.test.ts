import type { Weighin } from "@tdee/types/src/bdt";
import averageWeights from "./averageWeights";

const weighinAt = (weighinTime: string, weight: number): Weighin => ({
  weight,
  weighinTime,
  bodyFatPercentage: 20,
});

const averages = (weighins: Weighin[]) =>
  averageWeights(weighins).map(({ averageWeight }) => averageWeight);

test("starts at the first weight, and keeps the weigh-in's own fields", () => {
  const weighin = weighinAt("2021-12-22T08:02:00+0000", 80.4);

  expect(averageWeights([weighin])).toEqual([
    { ...weighin, averageWeight: 80.4 },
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
  ).toEqual([80, 80]);
});

test("rounds only what it shows, so small changes still add up", () => {
  const steady = Array.from({ length: 5 }, (_, i) =>
    weighinAt(`2021-12-2${i}T08:00:00+0000`, i === 0 ? 80 : 80.4),
  );

  expect(averages(steady)).toEqual([80, 80, 80.1, 80.1, 80.1]);
});

test("gives nothing for no weigh-ins", () => {
  expect(averageWeights([])).toEqual([]);
});
