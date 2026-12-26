import { distance, type Point } from "./point";

const along = ([x0, y0]: Point, [x1, y1]: Point, fraction: number): Point => [
  x0 + (x1 - x0) * fraction,
  y0 + (y1 - y0) * fraction,
];

export const limitCorners = (points: Point[], reach: number): Point[] =>
  points.flatMap((point, i) => {
    const previous = points[i - 1];
    if (!previous) return [point];
    const fraction = reach / distance(previous, point);
    return fraction < 0.5
      ? [
          along(previous, point, fraction),
          along(previous, point, 1 - fraction),
          point,
        ]
      : [point];
  });
