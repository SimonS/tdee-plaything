import type { JSX } from "react";
import type { Activity } from "@tdee/types/src/bdt";
import { ActivityEntry, ActivityHero } from "./activity-entry";
import { list } from "./activity-entry.module.css";
import { InkFilter } from "./route-sketch";

interface ActivitiesProps {
  activities: Activity[];
  withHero?: boolean;
}

export const Activities = ({
  activities,
  withHero,
}: ActivitiesProps): JSX.Element => {
  const [latest, ...earlier] = activities;
  const hero = withHero && latest;
  const listed = hero ? earlier : activities;
  return (
    <>
      <InkFilter />
      {hero && <ActivityHero activity={hero} />}
      <div className={list}>
        {listed.map((activity) => (
          <ActivityEntry key={activity.startDateLocalIso} activity={activity} />
        ))}
      </div>
    </>
  );
};

export default Activities;
