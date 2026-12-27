import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { activitySummary, activityTypeName } from "../media/activity-figures";
import { ActivitySketch } from "../media/activity-sketch";
import { Tile, type PlacedLog } from "./tile";
import { titleStyleFor } from "./title-style";

export const ActivityTile = ({
  activity,
  ...placed
}: PlacedLog & { activity: Activity }): JSX.Element => (
  <Tile
    {...placed}
    section="activities"
    type={activityTypeName(activity)}
    title={activity.title}
    titleStyle={titleStyleFor(activity.title, placed.place)}
    detail={activitySummary(activity)}
    picture={<ActivitySketch size="fill" activity={activity} />}
    shape={1.1}
  />
);
