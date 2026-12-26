// Algorithm: https://graphics.cs.ucdavis.edu/education/CAGDNotes/Chaikins-Algorithm/Chaikins-Algorithm.html
import type { Point } from "./point";

export const chaikinSmooth = (points: Point[], iterations: number): Point[] => {
  if (points.length < 3) return points;
  let result = points;
  for (let iter = 0; iter < iterations; iter++) {
    const next: Point[] = [result[0]!];
    for (let i = 0; i < result.length - 1; i++) {
      const [x0, y0] = result[i]!;
      const [x1, y1] = result[i + 1]!;
      next.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1]);
      next.push([0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
    }
    next.push(result[result.length - 1]!);
    result = next;
  }
  return result;
};
