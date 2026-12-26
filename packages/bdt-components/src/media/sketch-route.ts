import { chaikinSmooth } from "./chaikin";
import { decodePolyline } from "./decodePolyline";
import { normalisePolyline, type Point } from "./normalisePolyline";
import { ramerDouglasPeucker } from "./ramerDouglasPeucker";
import { turningPoints } from "./turningPoints";

export const SKETCH_WIDTH = 300;
export const SKETCH_HEIGHT = 260;

const SMALLEST_DETAIL = 3;
const CHAIKIN_ITERATIONS = 3;
const TURNS = { count: 3, apart: 60 };

interface RouteSketch {
  line: Point[];
  blots: Point[];
}

const nearestTo = ([x, y]: Point, line: Point[]): Point => {
  const distances = line.map(([px, py]) => Math.hypot(px - x, py - y));
  return line[distances.indexOf(Math.min(...distances))]!;
};

export const sketchRoute = (encodedPolyline: string): RouteSketch => {
  const route = normalisePolyline(decodePolyline(encodedPolyline), {
    width: SKETCH_WIDTH,
    height: SKETCH_HEIGHT,
  });
  const corners = ramerDouglasPeucker(route, SMALLEST_DETAIL);
  const line = chaikinSmooth(corners, CHAIKIN_ITERATIONS);
  const turns = turningPoints(corners, TURNS);

  return {
    line,
    blots: [line[0]!, ...turns.map((turn) => nearestTo(turn, line))],
  };
};
