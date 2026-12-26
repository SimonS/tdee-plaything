import {
  activityFigures,
  activitySummary,
  activityTypeName,
} from "./activity-figures";

const activity = {
  title: "Test Activity",
  activityType: "Run",
  startDateLocalIso: "2024-05-05T10:00:00",
};

const figure = (name: "distance" | "time" | "pace", given: object) => {
  const found = activityFigures({ ...activity, ...given })[name];
  return [found?.name, ...(found?.amounts ?? []).map((a) => a.number + a.unit)];
};

describe("activityFigures", () => {
  it.each([
    [804.672, "0.50 mi"],
    [1609.344, "1.00 mi"],
    [12345, "7.67 mi"],
  ])("gives %d metres in miles", (distanceMeters, expected) => {
    expect(figure("distance", { distanceMeters })).toEqual([
      "Distance",
      expected,
    ]);
  });

  it.each([
    [59, ["0m", "59s"]],
    [873, ["14m", "33s"]],
    [3599, ["59m", "59s"]],
    [3600, ["1h", "0m"]],
    [3911, ["1h", "5m"]],
    [7180, ["2h", "0m"]],
  ])(
    "writes %i seconds so it can't be read as a time of day",
    (movingTimeSeconds, expected) => {
      expect(figure("time", { movingTimeSeconds })).toEqual([
        "Time",
        ...expected,
      ]);
    },
  );

  it.each([
    [661, "5:31 /mi"],
    [1329, "11:05 /mi"],
  ])(
    "gives the pace of two miles in %i seconds, to the nearest second",
    (movingTimeSeconds, expected) => {
      expect(
        figure("pace", { distanceMeters: 3218.688, movingTimeSeconds }),
      ).toEqual(["Pace", expected]);
    },
  );

  it.each([
    [{ distanceMeters: 0, movingTimeSeconds: 1500 }, ["time"]],
    [{ movingTimeSeconds: 1500 }, ["time"]],
    [{ distanceMeters: 5000 }, ["distance"]],
    [{}, []],
  ])("leaves out what %j can't give", (given, expected) => {
    const figures = Object.entries(activityFigures({ ...activity, ...given }));

    expect(figures.filter(([, found]) => found).map(([name]) => name)).toEqual(
      expected,
    );
  });
});

describe("activitySummary", () => {
  it("gives the distance and time in one line", () => {
    expect(
      activitySummary({
        ...activity,
        distanceMeters: 5000,
        movingTimeSeconds: 1500,
      }),
    ).toBe("3.11 mi · 25m 0s");
  });

  it("is empty when there's nothing to sum up", () => {
    expect(activitySummary({ ...activity, distanceMeters: 0 })).toBe("");
  });
});

describe("activityTypeName", () => {
  it.each([
    ["Run", "Run"],
    ["WeightTraining", "Weight Training"],
    ["EBikeRide", "E Bike Ride"],
    ["HIIT", "HIIT"],
    ["HighIntensityIntervalTraining", "High Intensity Interval Training"],
  ])("writes %s as %s", (activityType, name) => {
    expect(activityTypeName({ ...activity, activityType })).toBe(name);
  });
});
