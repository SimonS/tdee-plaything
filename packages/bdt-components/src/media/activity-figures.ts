import type { Activity } from "@tdee/types/src/bdt";

export interface Figure {
  name: string;
  value: string;
  unit?: string;
}

const twoDigits = (n: number): string => String(n).padStart(2, "0");

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = twoDigits(seconds % 60);
  return h > 0 ? `${h}:${twoDigits(m)}:${s}` : `${m}:${s}`;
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
  const kilometres = distanceMeters && distanceMeters / 1000;
  return {
    distance: kilometres
      ? { name: "Distance", value: kilometres.toFixed(2), unit: "km" }
      : undefined,
    time: movingTimeSeconds
      ? { name: "Time", value: formatDuration(movingTimeSeconds) }
      : undefined,
    pace:
      kilometres && movingTimeSeconds
        ? {
            name: "Pace",
            value: formatDuration(Math.round(movingTimeSeconds / kilometres)),
            unit: "/km",
          }
        : undefined,
  };
};
