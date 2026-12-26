export type Point = [x: number, y: number];

export const distance = ([x0, y0]: Point, [x1, y1]: Point): number =>
  Math.hypot(x1 - x0, y1 - y0);
