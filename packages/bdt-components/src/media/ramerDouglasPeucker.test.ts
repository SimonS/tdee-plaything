import { ramerDouglasPeucker } from "./ramerDouglasPeucker";
import type { Point } from "./point";

describe("ramerDouglasPeucker", () => {
  it("returns empty array for empty input", () => {
    expect(ramerDouglasPeucker([], 0.0001)).toEqual([]);
  });

  it("returns a single point unchanged", () => {
    expect(ramerDouglasPeucker([[51.5, -0.1]], 0.0001)).toEqual([[51.5, -0.1]]);
  });

  it("returns two points unchanged", () => {
    const points: Point[] = [
      [0, 0],
      [1, 1],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });

  it("removes a collinear intermediate point", () => {
    // [1,0] lies exactly on the line [0,0]→[2,0]; perpendicular distance = 0
    const points: Point[] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [2, 0],
    ]);
  });

  it("preserves a point that deviates significantly from the line", () => {
    // Perpendicular distance of [1,1] from line [0,0]→[2,0] is 1.0, >> epsilon
    const points: Point[] = [
      [0, 0],
      [1, 1],
      [2, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [1, 1],
      [2, 0],
    ]);
  });

  it("removes intermediate points whose deviation is below epsilon", () => {
    // [1, 0.00001] is 0.00001 from line [0,0]→[2,0], which is below epsilon=0.0001
    const points: Point[] = [
      [0, 0],
      [1, 0.00001],
      [2, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [2, 0],
    ]);
  });

  it("preserves a point that deviates from a degenerate segment (start equals end)", () => {
    // When start === end the segment is degenerate; distance is straight Euclidean from start
    // [0,0] is sqrt(2) from [1,1], far above epsilon, so it must be preserved
    const points: Point[] = [
      [1, 1],
      [0, 0],
      [1, 1],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [1, 1],
      [0, 0],
      [1, 1],
    ]);
  });

  it("removes a point whose deviation equals epsilon exactly", () => {
    // [1, 0.0001] is exactly epsilon=0.0001 from line [0,0]→[2,0]; epsilon-boundary is exclusive
    const points: Point[] = [
      [0, 0],
      [1, 0.0001],
      [2, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [2, 0],
    ]);
  });

  it("reduces a route with many collinear points to just the endpoints", () => {
    const points: Point[] = [
      [0, 0],
      [0, 0.5],
      [0, 1],
      [0, 1.5],
      [0, 2],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [0, 2],
    ]);
  });

  it("keeps the corner of an L-shaped route and drops the points along its arms", () => {
    const points: Point[] = [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [0, 2],
      [2, 2],
    ]);
  });

  it("drops the middle of a near-straight diagonal away from the origin", () => {
    const points: Point[] = [
      [51.5, -0.1],
      [51.505, -0.09501],
      [51.51, -0.09],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [51.5, -0.1],
      [51.51, -0.09],
    ]);
  });

  it("collapses an out-and-back that barely leaves its start away from the origin", () => {
    const points: Point[] = [
      [51.5, -0.1],
      [51.50001, -0.1],
      [51.5, -0.1],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [51.5, -0.1],
      [51.5, -0.1],
    ]);
  });

  it.each([
    ["beyond the end", [2, 1], [0, 0], [1, 1]],
    ["behind the start", [0, 0], [2, 1], [3, 1]],
  ] satisfies [string, Point, Point, Point][])(
    "keeps a point %s of a line it nearly lies along",
    (_, farthest, start, end) => {
      const points = [start, farthest, end];
      expect(ramerDouglasPeucker(points, 0.5)).toEqual(points);
    },
  );

  it("keeps every bend before the farthest point of a zigzag", () => {
    const points: Point[] = [
      [0, 0],
      [1, 1],
      [2, 0],
      [3, 3],
      [4, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.0001)).toEqual([
      [0, 0],
      [1, 1],
      [2, 0],
      [3, 3],
      [4, 0],
    ]);
  });

  it("splits at the first of two equally distant points", () => {
    const points: Point[] = [
      [0, 0],
      [1, 1],
      [2, 1],
      [3, 0],
    ];
    expect(ramerDouglasPeucker(points, 0.5)).toEqual([
      [0, 0],
      [1, 1],
      [3, 0],
    ]);
  });
});
