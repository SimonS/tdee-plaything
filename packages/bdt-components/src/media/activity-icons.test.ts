import { activityIcon } from "./activity-icons";

describe("activityIcon", () => {
  it.each([
    ["WeightTraining", "a bar's end", /^M2 12h1 /],
    ["Ride", "a wheel", /^M2 18a3 3 /],
    ["Run", "a runner's head", /^M11\.007 5a2 2 /],
    ["Walk", "a walker's head", /^M11 5a2 2 /],
    ["Workout", "a stretcher's head", /^M14 5a2 2 /],
    ["Kitesurf", "a stretcher's head", /^M14 5a2 2 /],
  ])("draws %s, starting with %s", (activityType, _, start) => {
    expect(activityIcon(activityType)).toMatch(start);
  });
});
