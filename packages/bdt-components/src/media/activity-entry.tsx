import { Fragment, type JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { Activity, IsoDate } from "@tdee/types/src/bdt";
import { credits } from "../typography/credits.module.css";
import { display } from "../typography/display.module.css";
import {
  activityFigures,
  activitySummary,
  activityTypeName,
} from "./activity-figures";
import * as styles from "./activity-entry.module.css";
import { ActivitySketch } from "./activity-sketch";

interface ActivityProps {
  activity: Activity;
}

interface DatedActivityProps extends ActivityProps {
  day: IsoDate;
}

const ActivityCredits = ({
  day,
  activity,
}: DatedActivityProps): JSX.Element => (
  <Credits
    spot="activities"
    items={[activityTypeName(activity), dateCredit(day)]}
  />
);

export const StravaLink = ({ activity }: ActivityProps): JSX.Element | null =>
  activity.sourceId ? (
    <a href={`https://www.strava.com/activities/${activity.sourceId}`}>
      View on Strava
    </a>
  ) : null;

export const ActivityHero = ({
  day,
  activity,
}: DatedActivityProps): JSX.Element => {
  const { distance, time, pace } = activityFigures(activity);
  const figures = [distance, time, pace].filter(
    (figure) => figure !== undefined,
  );
  return (
    <article className={styles.hero}>
      <div className={styles.heroSketch}>
        <ActivitySketch
          size="large"
          activity={activity}
          routeName={`Route of ${activity.title}`}
        />
      </div>
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`h-entry ${styles.heroText}`}
      >
        <div className={styles.text}>
          <ActivityCredits day={day} activity={activity} />
          <h2
            // Stryker disable next-line StringLiteral: visual only
            className={`${display} ${styles.heroTitle}`}
          >
            {activity.title}
          </h2>
        </div>
        {figures.length > 0 && (
          <dl className={styles.figures}>
            {figures.map(({ name, amounts }) => (
              <div key={name}>
                <dt className={credits}>{name}</dt>
                <dd>
                  {amounts.map(({ number, unit }, i) => (
                    <Fragment key={unit}>
                      {i > 0 && " "}
                      {number}
                      <span className={styles.unit}>{unit}</span>
                    </Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <StravaLink activity={activity} />
      </div>
    </article>
  );
};

export const ActivityEntry = ({
  day,
  activity,
}: DatedActivityProps): JSX.Element => {
  const summary = activitySummary(activity);
  return (
    <article className={styles.entry}>
      <ActivitySketch size="thumbnail" activity={activity} />
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`h-entry ${styles.text}`}
      >
        <ActivityCredits day={day} activity={activity} />
        <h2
          // Stryker disable next-line StringLiteral: visual only
          className={`${display} ${styles.title}`}
        >
          {activity.title}
        </h2>
        {summary && <p className={styles.summary}>{summary}</p>}
        <StravaLink activity={activity} />
      </div>
    </article>
  );
};
