import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { StravaLink } from "./activity-entry";
import { activityFigures, activityTypeName, written } from "./activity-figures";
import { ActivitySketch } from "./activity-sketch";
import { EntryText } from "./entry-text";
import { entry, textTitle } from "./media-entry.module.css";

export const LoggedActivity = ({
  activity,
}: {
  activity: Activity;
}): JSX.Element => {
  const { distance, time } = activityFigures(activity);
  return (
    <article className={entry}>
      <ActivitySketch size="compact" activity={activity} />
      <EntryText
        title={
          distance ? `${activity.title}, ${written(distance)}` : activity.title
        }
        titleStyle={textTitle}
        spot="activities"
        type={activityTypeName(activity)}
        date={activity.startDateLocalIso}
        underDay
        credits={[time && written(time)]}
      >
        <StravaLink activity={activity} />
      </EntryText>
    </article>
  );
};
