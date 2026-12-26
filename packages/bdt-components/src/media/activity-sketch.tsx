import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { activityIcon } from "./activity-icons";
import { InkBlock, InkIcon, type InkBlockSize } from "./ink-block";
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

  return (
    <InkBlock size={size}>
      <InkIcon drawing={activityIcon(activity.activityType)} />
    </InkBlock>
  );
};
