import type { JSX, ReactNode } from "react";
import { SpotBlock } from "../spot-block/spot-block";
import * as styles from "./ink-block.module.css";
import type { Point } from "./point";
import { type Route, SKETCH_HEIGHT, SKETCH_WIDTH } from "./sketch-route";

export type InkBlockSize = "large" | "fill" | "thumbnail" | "compact";

interface InkBlockProps {
  size: InkBlockSize;
  name?: string;
  children: ReactNode;
}

const INK_FILTER_ID = "ink";
const WOBBLE = 9;
const SEED = 11;
const SPILL = 20;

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

export const Inked = ({ children }: { children: ReactNode }): JSX.Element => (
  <g filter={`url(#${INK_FILTER_ID})`}>{children}</g>
);

export const InkIcon = ({ drawing }: { drawing: string }): JSX.Element => (
  <g className={styles.icon}>
    <path className={styles.thick} d={drawing} />
    <path className={styles.thin} d={drawing} />
  </g>
);

const pathThrough = (line: Point[]): string =>
  `M${line.map((point) => point.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

export const InkRoute = ({ line, blots }: Route): JSX.Element => {
  const path = pathThrough(line);
  return (
    <>
      <path className={styles.thick} d={path} />
      <path className={styles.thin} d={path} />
      {blots.map(([cx, cy], i) => (
        <circle key={i} className={styles.blot} cx={cx} cy={cy} />
      ))}
    </>
  );
};

export const InkBlock = ({
  size,
  name,
  children,
}: InkBlockProps): JSX.Element => (
  <SpotBlock
    as="div"
    spot="activities"
    // Stryker disable next-line StringLiteral: visual only
    className={`${styles.block} ${styles[size]}`}
  >
    <svg
      viewBox={`0 0 ${SKETCH_WIDTH} ${SKETCH_HEIGHT}`}
      {...(name
        ? { role: "img", "aria-label": name }
        : { "aria-hidden": true })}
    >
      <Inked>{children}</Inked>
    </svg>
  </SpotBlock>
);
