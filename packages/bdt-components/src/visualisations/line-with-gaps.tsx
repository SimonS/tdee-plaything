import type { ComponentProps, JSX } from "react";
import { Curve } from "recharts";

type Point = {
  x: number | null;
  y: number | null;
  payload?: { weighinTime: number };
};

const longestJoinedGap = 30 * 24 * 60 * 60 * 1000;
// Stryker disable next-line ObjectLiteral: a point with no position breaks the line however it says so
const lineBreak: Point = { x: null, y: null };

const breakAtGaps = (points: readonly Point[]): Point[] =>
  points.flatMap((point, i) => {
    const previous = points[i - 1]?.payload;
    return previous &&
      point.payload!.weighinTime - previous.weighinTime > longestJoinedGap
      ? [lineBreak, point]
      : [point];
  });

export const LineWithGaps = (
  props: ComponentProps<typeof Curve>,
): JSX.Element => (
  <Curve {...props} points={breakAtGaps(props.points as Point[])} />
);
