import type { JSX } from "react";
import { InkBlock, type InkBlockSize, InkRoute } from "./ink-block";
import { sketchRoute } from "./sketch-route";

interface RouteSketchProps {
  encodedPolyline: string;
  size: InkBlockSize;
  name?: string;
}

export const RouteSketch = ({
  encodedPolyline,
  size,
  name,
}: RouteSketchProps): JSX.Element => (
  <InkBlock size={size} name={name}>
    <InkRoute {...sketchRoute(encodedPolyline)} />
  </InkBlock>
);
