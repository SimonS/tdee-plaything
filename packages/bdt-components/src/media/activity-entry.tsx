import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { formatDate } from "../dates/format-date";
import { Activity } from "@tdee/types/src/bdt";
import { RoutePreview } from "./RoutePreview";

interface ActivityProps {
  activity: Activity;
}

const formatDistance = (metres: number): string =>
  `${(metres / 1000).toFixed(2)} km`;

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
};

export const ActivityEntry = ({ activity }: ActivityProps): JSX.Element => {
  return (
    <article className="sidebar right">
      <div>
        <div>
          <div className="h-entry stack compressed">
            <header>
              <h2>{activity.title}</h2>
            </header>
            <Credits
              items={[
                activity.activityType,
                <time
                  key="date"
                  className="dt-published"
                  dateTime={activity.startDateLocalIso}
                >
                  {formatDate(activity.startDateLocalIso)}
                </time>,
                activity.distanceMeters
                  ? formatDistance(activity.distanceMeters)
                  : undefined,
                activity.movingTimeSeconds
                  ? formatDuration(activity.movingTimeSeconds)
                  : undefined,
              ]}
            />
            {activity.sourceId && (
              <a
                href={`https://www.strava.com/activities/${activity.sourceId}`}
              >
                View on Strava
              </a>
            )}
          </div>
        </div>
        <div style={{ maxWidth: "154px" }}>
          {activity.mapSummaryPolyline ? (
            <RoutePreview encodedPolyline={activity.mapSummaryPolyline} />
          ) : null}
        </div>
      </div>
    </article>
  );
};
