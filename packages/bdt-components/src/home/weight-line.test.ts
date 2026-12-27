import { WEIGHT_LINE_BOX, weightLine } from "./weight-line";

const weighing = (...weights: number[]) =>
  weights.map((weight) => ({
    weighinTime: "2022-03-09T08:01:00+0000",
    weight,
    bodyFatPercentage: 20,
  }));

const pointsOf = (line: string) =>
  line.split(" ").map((point) => point.split(",").map(Number));

describe("weightLine", () => {
  it("runs from left to right, with the heaviest at the top and the lightest at the bottom", () => {
    expect(pointsOf(weightLine(weighing(72, 70, 74)))).toEqual([
      [8, 65],
      [150, 110],
      [292, 20],
    ]);
  });

  it("stays inside its box", () => {
    const [left, top, width, height] = WEIGHT_LINE_BOX.split(" ").map(Number);

    for (const [x, y] of pointsOf(weightLine(weighing(72, 70, 74)))) {
      expect(x).toBeGreaterThan(left!);
      expect(x).toBeLessThan(left! + width!);
      expect(y).toBeGreaterThan(top!);
      expect(y).toBeLessThan(top! + height!);
    }
  });

  it("draws the last fourteen weigh-ins", () => {
    const recent = [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83];

    expect(weightLine(weighing(99, ...recent))).toBe(
      weightLine(weighing(...recent)),
    );
    expect(pointsOf(weightLine(weighing(...recent)))).toHaveLength(14);
  });

  it("is level when the weight hasn't changed", () => {
    expect(pointsOf(weightLine(weighing(70, 70)))).toEqual([
      [8, 110],
      [292, 110],
    ]);
  });

  it("is a single point for a single weigh-in", () => {
    expect(pointsOf(weightLine(weighing(70)))).toEqual([[8, 110]]);
  });
});
