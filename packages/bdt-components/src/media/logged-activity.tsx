import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { StravaLink } from "./activity-entry";
import {
  activityFigures,
  activityTypeName,
  writtenFigure,
} from "./activity-figures";
import { ActivitySketch } from "./activity-sketch";
import { EntryText } from "./entry-text";
import { entry, textTitle } from "./media-entry.module.css";

interface LoggedActivityProps {
  activity: Activity;
}

export const LoggedActivity = ({
  activity,
}: LoggedActivityProps): JSX.Element => {
  const { distance, time } = activityFigures(activity);
  return (
    <article className={entry}>
      <ActivitySketch size="compact" activity={activity} />
      <EntryText
        title={
          distance
            ? `${activity.title}, ${writtenFigure(distance)}`
            : activity.title
        }
        titleStyle={textTitle}
        spot="activities"
        type={activityTypeName(activity)}
        date={activity.startDateLocalIso}
        underDay
        credits={[time && writtenFigure(time)]}
      >
        <StravaLink activity={activity} />
      </EntryText>
    </article>
  );
};
