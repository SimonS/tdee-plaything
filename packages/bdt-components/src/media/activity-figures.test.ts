import { activityFigures, activitySummary } from "./activity-figures";

const activity = {
  title: "Test Activity",
  activityType: "Run",
  startDateLocalIso: "2024-05-05T10:00:00",
};

const figure = (name: "distance" | "time" | "pace", given: object) =>
  activityFigures({ ...activity, ...given })[name];

describe("activityFigures", () => {
  it.each([
    [804.672, "0.50"],
    [1609.344, "1.00"],
    [12345, "7.67"],
  ])("gives %d metres in miles", (distanceMeters, value) => {
    expect(figure("distance", { distanceMeters })).toEqual({
      name: "Distance",
      value,
      unit: "mi",
    });
  });

  it.each([
    [59, "0:59"],
    [65, "1:05"],
    [3600, "1:00:00"],
    [3661, "1:01:01"],
  ])("gives %i seconds as a clock time", (movingTimeSeconds, value) => {
    expect(figure("time", { movingTimeSeconds })).toEqual({
      name: "Time",
      value,
    });
  });

  it("gives the pace to the nearest second per mile", () => {
    expect(
      figure("pace", { distanceMeters: 3218.688, movingTimeSeconds: 661 }),
    ).toEqual({ name: "Pace", value: "5:31", unit: "/mi" });
  });

  it.each([
    [{ distanceMeters: 0, movingTimeSeconds: 1500 }, ["time"]],
    [{ movingTimeSeconds: 1500 }, ["time"]],
    [{ distanceMeters: 5000 }, ["distance"]],
    [{}, []],
  ])("leaves out what %j can't give", (given, expected) => {
    const figures = Object.entries(activityFigures({ ...activity, ...given }));

    expect(
      figures.filter(([, figure]) => figure).map(([name]) => name),
    ).toEqual(expected);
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

  it.each([
    [59, "0m 59s"],
    [873, "14m 33s"],
    [3599, "59m 59s"],
    [3600, "1h 0m"],
    [3911, "1h 5m"],
    [7180, "2h 0m"],
  ])("writes %i seconds so it can't be read as a time of day", (s, length) => {
    expect(activitySummary({ ...activity, movingTimeSeconds: s })).toBe(length);
  });

  it("is empty when there's nothing to sum up", () => {
    expect(activitySummary({ ...activity, distanceMeters: 0 })).toBe("");
  });
});
