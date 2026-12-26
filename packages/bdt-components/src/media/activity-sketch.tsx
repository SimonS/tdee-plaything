import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { activityIcon } from "./activity-icons";
import { InkBlock, type InkBlockSize } from "./ink-block";
import { icon, thick, thin } from "./ink-block.module.css";
import { RouteSketch } from "./route-sketch";

interface ActivitySketchProps {
  activity: Activity;
  size: InkBlockSize;
  routeName?: string;
}

export const ActivitySketch = ({
  activity,
  size,
  routeName,
}: ActivitySketchProps): JSX.Element => {
  if (activity.mapSummaryPolyline)
    return (
      <RouteSketch
        size={size}
        encodedPolyline={activity.mapSummaryPolyline}
        name={routeName}
      />
    );

  const drawing = activityIcon(activity.activityType);
  return (
    <InkBlock size={size}>
      <g className={icon}>
        <path className={thick} d={drawing} />
        <path className={thin} d={drawing} />
      </g>
    </InkBlock>
  );
};
