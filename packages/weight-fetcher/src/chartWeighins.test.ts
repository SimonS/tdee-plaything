import type { PostOrder } from "@tdee/types/src/bdt";
import chartWeighins from "./chartWeighins";

const posted: PostOrder = { date: "2022-01-18T08:00:00", databaseId: 1 };

test("leaves out weigh-ins with no weigh-in time, and the fields that order the lifelog", () => {
  const chart = chartWeighins([
    { weighinTime: "", weight: 79, bodyFatPercentage: 22, ...posted },
    {
      weighinTime: "2022-01-18T08:00:00+0000",
      weight: 80,
      bodyFatPercentage: 18,
      ...posted,
    },
  ]);

  expect(chart).toEqual([
    {
      weighinTime: "2022-01-18T08:00:00+0000",
      weight: 80,
      bodyFatPercentage: 18,
      rollingAverage: 80,
    },
  ]);
});

test("sorts weigh-ins oldest first", () => {
  const chart = chartWeighins([
    {
      weighinTime: "2022-01-14T08:00:00+0000",
      weight: 80,
      bodyFatPercentage: 18,
      ...posted,
    },
    {
      weighinTime: "2022-01-17T08:00:00+0000",
      weight: 71,
      bodyFatPercentage: 20,
      ...posted,
    },
    {
      weighinTime: "2022-01-15T08:00:00+0000",
      weight: 75,
      bodyFatPercentage: 21,
      ...posted,
    },
  ]);

  expect(chart.map(({ weight }) => weight)).toEqual([80, 75, 71]);
});

test("adds the average to each weigh-in", () => {
  const chart = chartWeighins([
    {
      weighinTime: "2022-01-17T08:00:00+0000",
      weight: 75,
      bodyFatPercentage: 20,
      ...posted,
    },
    {
      weighinTime: "2022-01-18T08:00:00+0000",
      weight: 77,
      bodyFatPercentage: 18,
      ...posted,
    },
  ]);

  expect(chart[0]!.rollingAverage).toBe(75);
  expect(chart[1]!.rollingAverage).toBeCloseTo(75.2, 3);
});
