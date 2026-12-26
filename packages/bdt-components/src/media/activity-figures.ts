import type { Activity } from "@tdee/types/src/bdt";

export interface Figure {
  name: string;
  value: string;
  unit?: string;
}

const METRES_PER_MILE = 1609.344;

const twoDigits = (n: number): string => String(n).padStart(2, "0");

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = twoDigits(seconds % 60);
  return h > 0 ? `${h}:${twoDigits(m)}:${s}` : `${m}:${s}`;
};

const formatLength = (seconds: number): string => {
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const minutes = Math.round(seconds / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

interface ActivityFigures {
  distance?: Figure;
  time?: Figure;
  pace?: Figure;
}

export const activityFigures = ({
  distanceMeters,
  movingTimeSeconds,
}: Activity): ActivityFigures => {
  const miles = distanceMeters && distanceMeters / METRES_PER_MILE;
  return {
    distance: miles
      ? { name: "Distance", value: miles.toFixed(2), unit: "mi" }
      : undefined,
    time: movingTimeSeconds
      ? { name: "Time", value: formatDuration(movingTimeSeconds) }
      : undefined,
    pace:
      miles && movingTimeSeconds
        ? {
            name: "Pace",
            value: formatDuration(Math.round(movingTimeSeconds / miles)),
            unit: "/mi",
          }
        : undefined,
  };
};

export const activitySummary = (activity: Activity): string => {
  const { distance } = activityFigures(activity);
  const { movingTimeSeconds } = activity;
  return [
    distance && `${distance.value} ${distance.unit}`,
    movingTimeSeconds && formatLength(movingTimeSeconds),
  ]
    .filter(Boolean)
    .join(" · ");
};
