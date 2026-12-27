import type { JSX } from "react";
import { chaikinSmooth } from "./chaikin";
import { Inked } from "./ink-block";
import { route } from "./not-found-route.module.css";
import type { Point } from "./point";
import { InkRoute } from "./route-sketch";

const sharp = (corner: Point): Point[] => [corner, corner, corner];

const corners: Point[] = [
  [62, 124],
  ...sharp([64, 10]),
  ...sharp([10, 86]),
  [88, 84],
  [108, 104],
  [128, 122],
  [154, 126],
  [180, 114],
  [188, 68],
  [178, 20],
  [152, 8],
  [126, 20],
  [116, 68],
  [126, 114],
  [154, 128],
  [204, 122],
  ...sharp([256, 124]),
  ...sharp([258, 10]),
  ...sharp([206, 86]),
  [292, 84],
];

const line = chaikinSmooth(corners, 2);
const blots = [line[0]!, line.at(-1)!];

export const NotFoundRoute = (): JSX.Element => (
  <svg className={route} viewBox="0 0 300 136" aria-hidden="true">
    <Inked>
      <InkRoute line={line} blots={blots} />
    </Inked>
  </svg>
);
