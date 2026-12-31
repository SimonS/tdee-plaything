import type { JSX } from "react";
import type { LifelogItemOf } from "@tdee/types/src/bdt";
import { ActivityEntry, ActivityHero } from "./activity-entry";
import { list } from "./activity-entry.module.css";

interface ActivitiesProps {
  activities: LifelogItemOf<"activity">[];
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
      {hero && <ActivityHero day={hero.day} activity={hero.entry} />}
      <div className={list}>
        {listed.map(({ day, entry }) => (
          <ActivityEntry
            key={entry.startDateLocalIso}
            day={day}
            activity={entry}
          />
        ))}
      </div>
    </>
  );
};

export default Activities;
