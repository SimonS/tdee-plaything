import type { JSX } from "react";
import type { Point } from "./point";
import * as styles from "./route-sketch.module.css";
import { SKETCH_HEIGHT, SKETCH_WIDTH, sketchRoute } from "./sketch-route";

interface RouteSketchProps {
  encodedPolyline: string;
  size: "large" | "thumbnail";
  name?: string;
}

const INK_FILTER_ID = "ink";
const WOBBLE = 9;
const SEED = 11;
const SPILL = 20;

const pathThrough = (line: Point[]): string =>
  `M${line.map((point) => point.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

export const InkFilter = (): JSX.Element => (
  <svg
    width="0"
    height="0"
    aria-hidden="true"
    // Stryker disable next-line ObjectLiteral,StringLiteral: visual only
    style={{ position: "absolute" }}
  >
    <defs>
      <filter
        id={INK_FILTER_ID}
        filterUnits="userSpaceOnUse"
        x={-SPILL}
        y={-SPILL}
        width={SKETCH_WIDTH + 2 * SPILL}
        height={SKETCH_HEIGHT + 2 * SPILL}
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.035"
          numOctaves="3"
          seed={SEED}
          result="noise"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="noise"
          scale={WOBBLE}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  </svg>
);

export const RouteSketch = ({
  encodedPolyline,
  size,
  name,
}: RouteSketchProps): JSX.Element => {
  const { line, blots } = sketchRoute(encodedPolyline);
  const path = pathThrough(line);

  return (
    <div
      // Stryker disable next-line StringLiteral: visual only
      className={`${styles.block} ${styles[size]}`}
    >
      <svg
        viewBox={`0 0 ${SKETCH_WIDTH} ${SKETCH_HEIGHT}`}
        {...(name
          ? { role: "img", "aria-label": name }
          : { "aria-hidden": true })}
      >
        <g filter={`url(#${INK_FILTER_ID})`}>
          <path className={styles.thick} d={path} />
          <path className={styles.thin} d={path} />
          {blots.map(([cx, cy], i) => (
            <circle key={i} className={styles.blot} cx={cx} cy={cy} />
          ))}
        </g>
      </svg>
    </div>
  );
};
