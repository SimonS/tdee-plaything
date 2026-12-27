import type { JSX } from "react";
import type { Weighin } from "@tdee/types/src/bdt";
import { Inked } from "./ink-block";
import { WEIGHT_LINE_BOX, weightLine } from "./weight-line";
import * as styles from "./weight-sketch.module.css";

interface WeightSketchProps {
  weighins: Weighin[];
  size: "large" | "small";
}

export const WeightSketch = ({
  weighins,
  size,
}: WeightSketchProps): JSX.Element => (
  <svg className={styles[size]} viewBox={WEIGHT_LINE_BOX} aria-hidden="true">
    <Inked>
      <polyline className={styles.line} points={weightLine(weighins)} />
    </Inked>
  </svg>
);
