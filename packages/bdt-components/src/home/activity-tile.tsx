import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { activitySummary, activityTypeName } from "../media/activity-figures";
import { ActivitySketch } from "../media/activity-sketch";
import { Tile, type PlacedLog } from "./tile";
import { TileTitle } from "./tile-title";

export const ActivityTile = ({
  activity,
  ...placed
}: PlacedLog & { activity: Activity }): JSX.Element => (
  <Tile
    {...placed}
    section="activities"
    type={activityTypeName(activity)}
    title={<TileTitle place={placed.place} text={activity.title} />}
    detail={activitySummary(activity)}
    picture={<ActivitySketch size="fill" activity={activity} />}
    shape={1.1}
  />
);
