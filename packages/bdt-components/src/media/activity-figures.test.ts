import { activityFigures } from "./activity-figures";

const activity = {
  title: "Test Activity",
  activityType: "Run",
  startDateLocalIso: "2024-05-05T10:00:00",
};

const figure = (name: string, given: object) =>
  activityFigures({ ...activity, ...given }).find((f) => f.name === name);

describe("activityFigures", () => {
  it.each([
    [500, "0.50"],
    [1000, "1.00"],
    [12345, "12.35"],
  ])("gives %i metres in kilometres", (distanceMeters, value) => {
    expect(figure("Distance", { distanceMeters })).toEqual({
      name: "Distance",
      value,
      unit: "km",
    });
  });

  it.each([
    [59, "0:59"],
    [65, "1:05"],
    [3600, "1:00:00"],
    [3661, "1:01:01"],
  ])("gives %i seconds as a clock time", (movingTimeSeconds, value) => {
    expect(figure("Time", { movingTimeSeconds })).toEqual({
      name: "Time",
      value,
    });
  });

  it("gives the pace to the nearest second per kilometre", () => {
    expect(
      figure("Pace", { distanceMeters: 2000, movingTimeSeconds: 661 }),
    ).toEqual({ name: "Pace", value: "5:31", unit: "/km" });
  });

  it("orders them distance, time, pace", () => {
    const names = activityFigures({
      ...activity,
      distanceMeters: 5000,
      movingTimeSeconds: 1500,
    }).map(({ name }) => name);

    expect(names).toEqual(["Distance", "Time", "Pace"]);
  });

  it.each([
    [{ distanceMeters: 0, movingTimeSeconds: 1500 }, ["Time"]],
    [{ movingTimeSeconds: 1500 }, ["Time"]],
    [{ distanceMeters: 5000 }, ["Distance"]],
    [{}, []],
  ])("leaves out what %j can't give", (given, expected) => {
    expect(
      activityFigures({ ...activity, ...given }).map(({ name }) => name),
    ).toEqual(expected);
  });
});
