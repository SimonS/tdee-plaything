import type { PostOrder } from "@tdee/types/src/bdt";
import chartWeighins from "./chartWeighins";

const posted: PostOrder = { date: "2022-01-18T08:00:00", databaseId: 1 };

test("leaves out weigh-ins with no weigh-in time, and the fields that order the lifelog", () => {
  const chart = chartWeighins([
    { weighinTime: "", weight: 79.172, bodyFatPercentage: 21.26, ...posted },
    {
      weighinTime: "2022-01-18T07:38:00+0000",
      weight: 76.642,
      bodyFatPercentage: 18.37,
      ...posted,
    },
  ]);

  expect(chart).toEqual([
    {
      weighinTime: "2022-01-18T07:38:00+0000",
      weight: 76.642,
      bodyFatPercentage: 18.37,
      rollingAverage: 76.642,
    },
  ]);
});

test("sorts weigh-ins oldest first", () => {
  const chart = chartWeighins([
    {
      weighinTime: "2022-01-14T07:38:00+0000",
      weight: 76.642,
      bodyFatPercentage: 18.37,
      ...posted,
    },
    {
      weighinTime: "2022-01-17T07:40:00+0000",
      weight: 74.892,
      bodyFatPercentage: 19.71,
      ...posted,
    },
    {
      weighinTime: "2022-01-15T08:33:00+0000",
      weight: 75.48,
      bodyFatPercentage: 19.82,
      ...posted,
    },
  ]);

  expect(chart.map(({ weight }) => weight)).toEqual([76.642, 75.48, 74.892]);
});

test("adds the average to each weigh-in", () => {
  const chart = chartWeighins([
    {
      weighinTime: "2022-01-17T07:40:00+0000",
      weight: 75,
      bodyFatPercentage: 19.71,
      ...posted,
    },
    {
      weighinTime: "2022-01-18T07:38:00+0000",
      weight: 77,
      bodyFatPercentage: 18.37,
      ...posted,
    },
  ]);

  expect(chart[0]!.rollingAverage).toBe(75);
  expect(chart[1]!.rollingAverage).toBeCloseTo(75.2, 3);
});
