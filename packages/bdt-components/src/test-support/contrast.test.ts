import { contrastRatio } from "./contrast";

describe("contrastRatio", () => {
  it.each([
    ["#000000", "#FFFFFF", 21],
    ["#FFFFFF", "#FFFFFF", 1],
    ["#FF0000", "#FFFFFF", 4],
    ["#00FF00", "#000000", 15.3],
    ["#0000FF", "#FFFFFF", 8.59],
    ["#777777", "#FFFFFF", 4.48],
    ["#020202", "#000000", 1.01],
  ])("%s against %s is %d:1", (a, b, ratio) => {
    expect(contrastRatio(a, b)).toBeCloseTo(ratio, 2);
  });

  it("is the same whichever colour comes first", () => {
    expect(contrastRatio("#FFFFFF", "#777777")).toBe(
      contrastRatio("#777777", "#FFFFFF"),
    );
  });

  it("reads lower-case hex", () => {
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 2);
  });
});
