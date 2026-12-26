import type { Point } from "./normalisePolyline";
import { turningPoints } from "./turningPoints";

describe("turningPoints", () => {
  it("gives the sharpest turns first", () => {
    const line: Point[] = [
      [0, 0],
      [100, 0],
      [200, 20],
      [200, 120],
      [190, 0],
    ];
    expect(turningPoints(line, { count: 2, apart: 10 })).toEqual([
      [200, 120],
      [200, 20],
    ]);
  });

  it("measures a turn that crosses due west by its smaller angle", () => {
    const line: Point[] = [
      [300, 100],
      [200, 101],
      [100, 100],
      [100, 200],
    ];
    expect(turningPoints(line, { count: 1, apart: 10 })).toEqual([[100, 100]]);
  });

  it("passes over a turn too near the start or a sharper turn", () => {
    const line: Point[] = [
      [0, 0],
      [5, 0],
      [0, 100],
      [100, 100],
      [100, 109],
      [0, 200],
    ];
    expect(turningPoints(line, { count: 3, apart: 10 })).toEqual([
      [0, 100],
      [100, 100],
    ]);
  });

  it("keeps a turn exactly as far away as asked", () => {
    const line: Point[] = [
      [0, 0],
      [10, 0],
      [10, 50],
    ];
    expect(turningPoints(line, { count: 3, apart: 10 })).toEqual([[10, 0]]);
  });

  it("finds none in a straight line between two points", () => {
    const line: Point[] = [
      [0, 0],
      [100, 0],
    ];
    expect(turningPoints(line, { count: 3, apart: 10 })).toEqual([]);
  });
});
