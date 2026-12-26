// Algorithm: https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm
import { distance, type Point } from "./point";

const distanceFromSegment = (
  [x, y]: Point,
  start: Point,
  end: Point,
): number => {
  const [x0, y0] = start;
  const [dx, dy] = [end[0] - x0, end[1] - y0];
  const along = ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy) || 0;
  const t = Math.max(0, Math.min(1, along));
  return distance([x, y], [x0 + t * dx, y0 + t * dy]);
};

export const ramerDouglasPeucker = (
  points: Point[],
  epsilon: number,
): Point[] => {
  // Stryker disable next-line EqualityOperator: two points come back as an equal copy
  if (points.length <= 2) return points;
  const start = points[0]!;
  const end = points[points.length - 1]!;
  let maxDist = 0;
  let maxIndex = 0;
  // Stryker disable next-line EqualityOperator: the end point's distance from its own segment is rounding error
  for (let i = 1; i < points.length - 1; i++) {
    const dist = distanceFromSegment(points[i]!, start, end);
    if (dist > maxDist) {
      maxDist = dist;
      maxIndex = i;
    }
  }
  if (maxDist > epsilon) {
    const left = ramerDouglasPeucker(points.slice(0, maxIndex + 1), epsilon);
    const right = ramerDouglasPeucker(points.slice(maxIndex), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
};
