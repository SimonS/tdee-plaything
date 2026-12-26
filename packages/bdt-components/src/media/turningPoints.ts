import type { Point } from "./normalisePolyline";

interface TurningPointsOptions {
  count: number;
  apart: number;
}

const heading = ([x0, y0]: Point, [x1, y1]: Point): number =>
  Math.atan2(y1 - y0, x1 - x0);

const turn = (before: Point, at: Point, after: Point): number => {
  const change = Math.abs(heading(at, after) - heading(before, at));
  return Math.min(change, 2 * Math.PI - change);
};

const distance = ([x0, y0]: Point, [x1, y1]: Point): number =>
  Math.hypot(x1 - x0, y1 - y0);

export const turningPoints = (
  line: Point[],
  { count, apart }: TurningPointsOptions,
): Point[] => {
  const [start, ...rest] = line;
  const sharpestFirst = rest
    .slice(0, -1)
    .map((at, i) => ({ at, turn: turn(line[i]!, at, line[i + 2]!) }))
    .sort((a, b) => b.turn - a.turn);

  const kept = [start!];
  for (const { at } of sharpestFirst) {
    if (kept.every((other) => distance(at, other) >= apart)) kept.push(at);
  }
  return kept.slice(1, count + 1);
};
