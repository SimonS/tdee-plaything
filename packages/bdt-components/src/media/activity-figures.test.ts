import { activityFigures } from "./activity-figures";

const activity = {
  title: "Test Activity",
  activityType: "Run",
  startDateLocalIso: "2024-05-05T10:00:00",
};

const figure = (name: "distance" | "time" | "pace", given: object) =>
  activityFigures({ ...activity, ...given })[name];

describe("activityFigures", () => {
  it.each([
    [500, "0.50"],
    [1000, "1.00"],
    [12345, "12.35"],
  ])("gives %i metres in kilometres", (distanceMeters, value) => {
    expect(figure("distance", { distanceMeters })).toEqual({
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
    expect(figure("time", { movingTimeSeconds })).toEqual({
      name: "Time",
      value,
    });
  });

  it("gives the pace to the nearest second per kilometre", () => {
    expect(
      figure("pace", { distanceMeters: 2000, movingTimeSeconds: 661 }),
    ).toEqual({ name: "Pace", value: "5:31", unit: "/km" });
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
