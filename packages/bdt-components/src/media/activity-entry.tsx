import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { Activity } from "@tdee/types/src/bdt";
import { credits } from "../typography/credits.module.css";
import { activityFigures } from "./activity-figures";
import * as styles from "./activity-entry.module.css";
import { RouteSketch } from "./route-sketch";

interface ActivityProps {
  activity: Activity;
}

const ActivityCredits = ({ activity }: ActivityProps): JSX.Element => (
  <Credits
    spot="activities"
    items={[activity.activityType, dateCredit(activity.startDateLocalIso)]}
  />
);

const StravaLink = ({ activity }: ActivityProps): JSX.Element | null =>
  activity.sourceId ? (
    <a href={`https://www.strava.com/activities/${activity.sourceId}`}>
      View on Strava
    </a>
  ) : null;

export const ActivityHero = ({ activity }: ActivityProps): JSX.Element => {
  const figures = activityFigures(activity);
  return (
    <article className={styles.hero}>
      {activity.mapSummaryPolyline && (
        <div className={styles.heroRoute}>
          <RouteSketch
            encodedPolyline={activity.mapSummaryPolyline}
            name={`Route of ${activity.title}`}
          />
        </div>
      )}
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`h-entry ${styles.heroText}`}
      >
        <div className={styles.text}>
          <ActivityCredits activity={activity} />
          <h2 className={styles.heroTitle}>{activity.title}</h2>
        </div>
        {figures.length > 0 && (
          <dl className={styles.figures}>
            {figures.map(({ name, value, unit }) => (
              <div key={name}>
                <dt className={credits}>{name}</dt>
                <dd>
                  {value}
                  {unit && <span className={styles.unit}> {unit}</span>}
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

export const ActivityEntry = ({ activity }: ActivityProps): JSX.Element => {
  const figures = activityFigures(activity).filter(
    ({ name }) => name !== "Pace",
  );
  return (
    <article className={styles.entry}>
      {activity.mapSummaryPolyline && (
        <RouteSketch encodedPolyline={activity.mapSummaryPolyline} />
      )}
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`h-entry ${styles.text}`}
      >
        <ActivityCredits activity={activity} />
        <h2 className={styles.title}>{activity.title}</h2>
        {figures.length > 0 && (
          <p className={styles.summary}>
            {figures
              .map(({ value, unit }) => (unit ? `${value} ${unit}` : value))
              .join(" · ")}
          </p>
        )}
        <StravaLink activity={activity} />
      </div>
    </article>
  );
};
