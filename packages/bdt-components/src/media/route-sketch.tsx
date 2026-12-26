import type { JSX } from "react";
import { InkBlock, type InkBlockSize } from "./ink-block";
import { blot, thick, thin } from "./ink-block.module.css";
import type { Point } from "./point";
import { sketchRoute } from "./sketch-route";

interface RouteSketchProps {
  encodedPolyline: string;
  size: InkBlockSize;
  name?: string;
}

const pathThrough = (line: Point[]): string =>
  `M${line.map((point) => point.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

export const RouteSketch = ({
  encodedPolyline,
  size,
  name,
}: RouteSketchProps): JSX.Element => {
  const { line, blots } = sketchRoute(encodedPolyline);
  const path = pathThrough(line);

  return (
    <InkBlock size={size} name={name}>
      <path className={thick} d={path} />
      <path className={thin} d={path} />
      {blots.map(([cx, cy], i) => (
        <circle key={i} className={blot} cx={cx} cy={cy} />
      ))}
    </InkBlock>
  );
};
