import type { ComponentProps, JSX } from "react";
import { Curve, type DotItemDotProps } from "recharts";
import { dayLength } from "../dates/day-length";

type Point = {
  x: number | null;
  y: number | null;
  payload?: { weighinTime: number };
};

const longestJoinedGap = 30 * dayLength;
// Stryker disable next-line ObjectLiteral: a point with no position breaks the line however it says so
const lineBreak: Point = { x: null, y: null };

const areJoined = (earlier?: Point, later?: Point): boolean =>
  earlier !== undefined &&
  later !== undefined &&
  later.payload!.weighinTime - earlier.payload!.weighinTime <= longestJoinedGap;

const breakAtGaps = (points: readonly Point[]): Point[] =>
  points.flatMap((point, i) =>
    areJoined(points[i - 1], point) ? [point] : [lineBreak, point],
  );

export const LineWithGaps = (
  props: ComponentProps<typeof Curve>,
): JSX.Element => (
  <Curve {...props} points={breakAtGaps(props.points as Point[])} />
);

export const LoneReading = ({
  points,
  index,
  cx,
  cy,
  stroke,
}: DotItemDotProps): JSX.Element | null => {
  const readings = points as readonly Point[];
  const reading = readings[index];
  return areJoined(readings[index - 1], reading) ||
    areJoined(reading, readings[index + 1]) ? null : (
    <circle key={index} cx={cx} cy={cy} r={2} fill={stroke} />
  );
};
